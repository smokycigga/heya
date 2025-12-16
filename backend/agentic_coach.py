"""
Agentic Coaching Engine
Uses LLM via Groq for personalized learning advice
"""

import httpx
import json
import os
import math

# Groq Configuration
GROQ_API_KEY = os.getenv("GROQ_API_KEY", "gsk_...")
GROQ_BASE_URL = "https://api.groq.com/openai/v1"
MODEL = "meta-llama/llama-3.3-70b-versatile" # upgraded model for better reasoning

async def analyze_specific_test(
    test_results: dict,
    question_analysis: list,
    topic_performance: list,
    subjects: list
) -> dict:
    """
    Analyze a SPECIFIC test with 'Real Exam' logic.
    Handles aborted tests and provides brutally honest, actionable feedback.
    """
    
    # 1. EXTRACT DATA
    total_qs = test_results.get('total', 0)
    correct = test_results.get('correct', 0)
    incorrect = test_results.get('incorrect', 0)
    attempts = correct + incorrect
    time_taken = test_results.get('time_taken_seconds', 0)
    score = correct * 4 - incorrect * 1
    
    # 2. DETECT ABORTED / NON-SERIOUS ATTEMPTS
    # Logic: If time is < 5% of expected time (assuming 2 min/Q) OR attempts < 5% of total
    avg_time_per_attempt = time_taken / attempts if attempts > 0 else 0
    
    if attempts < 3 or time_taken < 120 or (attempts > 5 and avg_time_per_attempt < 15):
        reason = "Test Ended Early"
        if attempts > 5 and avg_time_per_attempt < 15:
            reason = "Speed Spamming Detected"
            
        return {
            "success": True,
            "advice": {
                "greeting": reason,
                "performance_analysis": f"You attempted {attempts} questions in just {time_taken // 60} minutes ({avg_time_per_attempt:.1f}s per question). This is likely blind guessing. Please attempt the test seriously to get a valid analysis.",
                "error_patterns": {"guessing_blindly": 100, "conceptual_gaps": 0, "silly_mistakes": 0, "time_issues": 0},
                "marks_lost_analysis": {"total_lost": 0, "primary_reason": "Non-serious attempt"},
                "weak_topics_this_test": [],
                "immediate_action": {
                    "topic_to_revise": "Honesty in Self-Assessment",
                    "why": "Real improvement requires real effort",
                    "resource": "Take your time next time"
                },
                "study_plan": ["Attempt a full mock test with proper time management"],
                "recommended_resources": [],
                "motivation": "You can't fool the metrics. Slow down and think.",
                "ai_generated": False,
                "is_aborted": True
            }
        }

    # 3. PREPARE REALISTIC PROMPT
    # Calculate real metrics to feed the AI
    accuracy = (correct / attempts * 100) if attempts > 0 else 0
    avg_time_per_q = (time_taken / attempts) if attempts > 0 else 0
    
    # Identify "Death Traps" (if we had per-question time, we'd use that. For now, infer from incorrects)
    mistakes = [qa for qa in question_analysis if qa['is_attempted'] and not qa['is_correct']]
    
    # Format mistakes for prompt
    mistake_details = []
    for m in mistakes[:10]: # Top 10 mistakes
        mistake_details.append(f"- {m['subject']} / {m['topic']}: Incorrect")

    subjects_str = ', '.join(subjects) if subjects else 'Mixed'
    
    prompt = f"""You are a no-nonsense JEE exam strategist. Analyze this specific test attempt.
    
    ## TEST DATA
    - Subjects: {subjects_str}
    - Time Spent: {time_taken // 60} minutes (Avg {avg_time_per_q:.1f} sec/question)
    - Attempted: {attempts}/{total_qs} questions
    - Accuracy: {accuracy:.1f}% ({correct} Correct, {incorrect} Wrong)
    - Score: {score} marks
    
    ## MISTAKE LOG (Sample):
    {chr(10).join(mistake_details) if mistake_details else "No specific mistake data"}
    
    ## YOUR ANALYSIS RULES:
    1. **Be Real**: If they scored negative, say "You're guessing blindly." If they scored 10-20%, say "Concepts are weak, stop attempting hard questions."
    2. **Avoid "Time Issues"**: Unless they attempted >80% of questions and ran out of time, do NOT blame time management. 
    3. **Focus on Selectivity**: For low scorers, the issue is usually attempting questions they don't know (Negative marking).
    4. **Actionable Advice**: Give ONE specific thing to do immediately.
    
    Return VALID JSON:
    {{
        "greeting": "Sharp, realistic 1-liner.",
        "performance_analysis": "3 sentences. 1. Reality check on score. 2. Comment on question selection (blind guessing vs good attempts). 3. The verdict.",
        "error_patterns": {{
            "conceptual_gaps": [Estimate % based on basic errors],
            "guessing_blindly": [Estimate % based on negative marks],
            "careless_mistakes": [Estimate %],
            "genuine_attempts": [Remaining %]
        }},
        "marks_lost_analysis": {{
            "total_lost_in_this_test": {correct * 4 - score}, 
            "primary_reason": "E.g., 'Negative marking from guessing' or 'Lack of revision'"
        }},
        "immediate_action": {{
            "topic_to_revise": "The one subject/topic causing most negatives",
            "why": "Brief reason",
            "resource": "Specific chapter in HC Verma/NCERT/MS Chauhan"
        }},
         "motivation": "Short, tough-love encouragement. E.g. 'Accuracy first, speed later.'"
    }}
    """

    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.post(
                f"{GROQ_BASE_URL}/chat/completions",
                headers={"Authorization": f"Bearer {GROQ_API_KEY}"},
                json={
                    "model": MODEL,
                    "messages": [
                        {"role": "system", "content": "You are a senior JEE coach. You give brutally honest, data-backed analysis. No fluff."},
                        {"role": "user", "content": prompt}
                    ],
                    "temperature": 0.5,
                    "max_tokens": 1000
                }
            )
            
            if response.status_code != 200:
                return _get_minimal_error_response("AI Service Unavailable")
                
            content = response.json()['choices'][0]['message']['content']
            
            # Robust JSON parsing
            import re
            json_match = re.search(r'\{[\s\S]*\}', content)
            if json_match:
                advice = json.loads(json_match.group())
                advice["ai_generated"] = True
                return {"success": True, "advice": advice}
            else:
                return _get_minimal_error_response("Analysis Parsing Failed")

    except Exception as e:
        print(f"Coach Error: {e}")
        return _get_minimal_error_response(str(e))


async def generate_multi_subject_coaching(
    subject_performance: dict,
    recent_performance: dict,
    user_stats: dict,
    current_test_subject: str = None
) -> dict:
    """
    Generate overall coaching strategy based on aggregation of tests.
    """
    
    # 1. DETECT IF NEW USER (Low Data)
    total_attempts_all_time = user_stats.get('total_questions_attempted', 0)
    if total_attempts_all_time < 20:
         return {
            "greeting": "Welcome to your JEE Journey!",
            "performance_analysis": "Detailed AI analysis kicks in after you've solved about 20-30 questions. For now, focus on completing at least one full chapter test.",
            "error_patterns": {"conceptual_gaps": 0, "silly_mistakes": 0, "time_issues": 0, "careless_mistakes": 0},
            "marks_lost_analysis": {"total_lost": 0, "primary_reason": "Not enough data"},
            "progress_forecast": {"current_accuracy": 0, "projected_30_day": "N/A", "conditions": "Start practicing"},
            "confidence_detector": {"status": "balanced", "reason": "New student", "recommendation": "Take your first test"},
            "time_accuracy_insight": "Accuracy metrics will appear here.",
            "focus_topics": [],
            "weak_topic_advice": {"topic": "Basics", "why_struggling": "N/A", "study_tip": "Start with NCERT"},
            "daily_targets": {"questions": 20, "breakdown": [], "time_minutes": 60, "focus_message": "Build a habit"},
            "recommended_resources": [],
            "study_plan": ["Day 1: Read a Theory Chapter", "Day 2: Solve 10 Easy Questions", "Day 3: Review solutions"],
            "motivation": "The journey of a thousand miles begins with a single step.",
            "next_focus": "Complete your first proper assessment.",
            "ai_generated": False,
            "is_new_user": True
        }

    # 2. PREPARE CONTEXT FOR AI
    # Filter valid subjects (where user has actually attempted questions)
    valid_subjects = [
        (s, p) for s, p in subject_performance.items() 
        if p.get('attempted', 0) > 5
    ]
    valid_subjects.sort(key=lambda x: x[1]['accuracy']) # Sort by accuracy ascending (weakest first)
    
    if not valid_subjects:
        return _get_minimal_error_response("Insufficient Subject Data")

    weakest_subject = valid_subjects[0][0]
    weakest_topic = valid_subjects[0][1]['weak_topics'][0] if valid_subjects[0][1].get('weak_topics') else "General"
    
    prompt = f"""Act as a JEE Advanced Rank 1 Mentor. Analyze this student's profile.
    
    ## STUDENT PROFILE
    - Overall Accuracy: {user_stats.get('overall_accuracy', 0):.1f}%
    - Questions Solved: {total_attempts_all_time}
    - Weakest Link: {weakest_subject} ({valid_subjects[0][1]['accuracy']:.1f}% accuracy)
    - Specific Struggle: {weakest_topic}
    
    ## INSTRUCTIONS:
    1. **Forecast**: If they keep this accuracy, what is their likely JEE rank? (Be honest, e.g., "Not qualifying" or "Top 10k")
    2. **Study Plan**: Give a concrete 3-day plan to fix {weakest_topic}. NOT "revise theory". Say "Read NCERT Pg 45-50, then solve 20 PYQ".
    3. **Resources**: Recommend ONE specific YouTuber or Book for {weakest_topic} (e.g. "Mohit Tyagi" or "Cengage").
    
    Return VALID JSON matching the frontend schema (greeting, performance_analysis, error_patterns, confidence_detector, focus_topics, daily_targets, motivation, next_focus, study_plan, weak_topic_advice)."""

    try:
        async with httpx.AsyncClient(timeout=45.0) as client:
            response = await client.post(
                f"{GROQ_BASE_URL}/chat/completions",
                headers={"Authorization": f"Bearer {GROQ_API_KEY}"},
                json={
                    "model": MODEL,
                    "messages": [
                         {"role": "system", "content": "You are a top-tier educational strategist. Return strict JSON."},
                         {"role": "user", "content": prompt}
                    ],
                    "temperature": 0.6,
                    "max_tokens": 1500
                }
            )
            
            content = response.json()['choices'][0]['message']['content']
            
            # JSON Parse Logic from previous implementations
            import re
            json_match = re.search(r'\{[\s\S]*\}', content)
            
            if json_match:
                advice = json.loads(json_match.group())
                
                # Enforce schema fields if AI missed them
                if "error_patterns" not in advice:
                    advice["error_patterns"] = {"conceptual_gaps": 50, "careless": 30, "other": 20}
                if "marks_lost_analysis" not in advice:
                    advice["marks_lost_analysis"] = {"total_lost": 0, "primary_reason": "Analysis pending"}
                    
                advice["ai_generated"] = True
                advice["multi_subject"] = True
                return advice

    except Exception as e:
        print(f"Global Coach error: {e}")
        return _get_minimal_error_response("Global Analysis Unavailable")

    return _get_minimal_error_response("Unknown Error")


def _get_minimal_error_response(reason: str) -> dict:
    """Return a clean safe state when things go wrong, preventing UI crashes."""
    return {
        "success": True,
        "advice": {
            "greeting": "Analysis Pending",
            "performance_analysis": f"We need a bit more data to generate a reliable analysis. ({reason})",
            "error_patterns": {"data_insufficient": 100},
            "marks_lost_analysis": {"total_lost": 0, "primary_reason": "N/A"},
            "weak_topics_this_test": [],
            "immediate_action": {"topic_to_revise": "Practice More", "why": "More data needed", "resource": "N/A"},
            "study_plan": ["Solve 5 questions"],
            "recommended_resources": [],
            "motivation": "Keep going!",
            "ai_generated": False,
            "fallback": True
        }
    }

async def generate_weekly_report(user_stats: dict, last_7_days_activity: dict) -> dict:
    """
    Generate a nicely formatted Weekly Report Card.
    """
    
    # Check if enough data exists
    if last_7_days_activity['total_questions'] < 5:
        return {
            "grade": "N/A",
            "title": "Week Just Started!",
            "remarks": "You haven't done enough activity this week to generate a grade. Solve at least 5 questions to unlock your report card.",
            "stats": {"hours": 0, "questions": 0, "accuracy": 0},
            "strengths": [],
            "weaknesses": [],
            "plan": ["Solve 5 questions today", "Review a topic you like"],
            "tip": "Consistency beats intensity. Start small."
        }

    prompt = f"""
    Act as a strict but encouraging Headmaster. Generate a Weekly Report Card for this student.
    
    ## WEEKLY DATA
    - Questions Solved: {last_7_days_activity['total_questions']}
    - Accuracy: {last_7_days_activity['accuracy']:.1f}%
    - Study Time: {last_7_days_activity['hours_spent']:.1f} hours
    - Active Days: {last_7_days_activity['active_days_count']}/7
    
    ## OVERALL PROFILE
    - Strong Topics: {', '.join(user_stats.get('strongest_topics', []))}
    - Weak Topics: {', '.join(user_stats.get('weakest_topics', []))}
    
    ## INSTRUCTIONS
    1. **Assign a Grade**: (A+, A, B, C, D, F) based on effort (questions/time) AND accuracy.
       - >80% acc & >50 Qs = A+
       - <50% acc = D/F
    2. **Title**: A catchy 3-5 word summary (e.g., "Crushing it!", "Needs serious rework").
    3. **Remarks**: 2-3 sentences. Be specific. If accuracy is low, say "Stop guessing". If high, say "Focus on speed".
    4. **Weaknesses**: List 2-3 weak areas with a 3-word action (e.g. "Rotational Motion": "Solve HCV Ch 10").
    5. **Plan**: 3 specific tasks for next week.
    
    Return VALID JSON:
    {{
        "grade": "A",
        "title": "...",
        "remarks": "...",
        "stats": {{ "hours": 5.2, "questions": 45, "accuracy": 82 }},
        "strengths": ["Topic 1", "Topic 2"],
        "weaknesses": [
            {{ "topic": "Weak Topic 1", "advice": "Short advice" }}
        ],
        "plan": ["Task 1", "Task 2", "Task 3"],
        "tip": "One generic productivity tip"
    }}
    """
    
    try:
        async with httpx.AsyncClient(timeout=45.0) as client:
            response = await client.post(
                f"{GROQ_BASE_URL}/chat/completions",
                headers={"Authorization": f"Bearer {GROQ_API_KEY}"},
                json={
                    "model": MODEL,
                    "messages": [
                         {"role": "system", "content": "You are a school principal generating a report card. Return strict JSON."},
                         {"role": "user", "content": prompt}
                    ],
                    "temperature": 0.6,
                    "max_tokens": 1000
                }
            )
            
            content = response.json()['choices'][0]['message']['content']
            
            import re
            json_match = re.search(r'\{[\s\S]*\}', content)
            
            if json_match:
                report = json.loads(json_match.group())
                # Ensure stats match actuals, don't let AI hallucinate numbers
                report['stats'] = {
                    "hours": round(last_7_days_activity['hours_spent'], 1),
                    "questions": last_7_days_activity['total_questions'],
                    "accuracy": round(last_7_days_activity['accuracy'], 1)
                }
                return report
                
    except Exception as e:
        print(f"Weekly Report Error: {e}")
        
        
    # Smart Fallback if AI fails: Generate a data-driven report locally
    return _generate_smart_fallback(user_stats, last_7_days_activity)

def _generate_smart_fallback(user_stats: dict, activity: dict) -> dict:
    """
    Generates a realistic report card locally based on rules, 
    ensuring the user never sees an error message.
    """
    accuracy = activity.get('accuracy', 0)
    questions = activity.get('total_questions', 0)
    hours = activity.get('hours_spent', 0)
    
    # 1. Determine Grade
    grade = "C"
    title = "Room for Improvement"
    remarks = "You're showing up, but we need to sharpen the focus."
    
    if accuracy >= 80 and questions > 40:
        grade = "A+"
        title = "Absolute Dominance!"
        remarks = "Incredible work this week. Your accuracy is elite, and volume is high. Maintain this rhythm."
    elif accuracy >= 70 and questions > 20:
        grade = "A"
        title = "Solid Progress"
        remarks = "You have a good grasp of the concepts. Try to increase your speed slightly while maintaining this accuracy."
    elif accuracy >= 60:
        grade = "B"
        title = "Good, But Push Harder"
        remarks = "You're passing, but just barely safe. Review your incorrect answers deeper to jump to the A-tier."
    elif accuracy < 40:
        grade = "D"
        title = "Conceptual Gaps Detected"
        remarks = "Your accuracy is concerning. Stop solving new questions and go back to reading theory for your weak topics."
    
    # 2. Generate Weakness Advice
    weaknesses = []
    raw_weakness = user_stats.get('weakest_topics', [])
    for topic in raw_weakness[:3]:
        weaknesses.append({
            "topic": topic,
            "advice": "Review NCERT & Solved Examples"
        })
    
    if not weaknesses:
        weaknesses = [{"topic": "General Accuracy", "advice": "Avoid negative marking"}]
        
    # 3. Generate Plan
    plan = [
        f"Analyze your {int(questions * (1 - accuracy/100))} mistakes from last week",
        "Complete 2 timed chapter tests",
        "Revise formulas for " + (raw_weakness[0] if raw_weakness else "Physics")
    ]
    
    # 4. Tip
    tips = [
        "Read the question twice before answering.",
        "Eliminate options to improve guessing accuracy.",
        "Don't spend more than 3 minutes on a single question.",
        "Review your notes every night for 15 minutes."
    ]
    import random
    selected_tip = random.choice(tips)

    return {
        "grade": grade,
        "title": title,
        "remarks": remarks,
        "stats": {
            "hours": round(hours, 1),
            "questions": questions,
            "accuracy": round(accuracy, 1)
        },
        "strengths": user_stats.get('strongest_topics', [])[:3],
        "weaknesses": weaknesses,
        "plan": plan,
        "tip": selected_tip,
        "fallback": True
    }
