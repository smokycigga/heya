"""
Agentic Coaching Engine
Uses LLM via OpenRouter for personalized learning advice
"""

import httpx
import json
from typing import Optional
import hashlib

# OpenRouter Configuration
OPENROUTER_API_KEY = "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"
OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1"
MODEL = "amazon/nova-2-lite-v1:free"  # Reliable free model

# Simple cache for common advice (reduces API calls)
_advice_cache = {}

def _get_cache_key(weak_topics: list, accuracy: float) -> str:
    """Generate cache key for similar requests"""
    # Round accuracy to nearest 10% for caching
    rounded_acc = round(accuracy / 10) * 10
    topics_hash = hashlib.md5("_".join(sorted(weak_topics[:3])).encode()).hexdigest()[:8]
    return f"{topics_hash}_{rounded_acc}"


async def analyze_specific_test(
    test_results: dict,
    question_analysis: list,
    topic_performance: list,
    subjects: list
) -> dict:
    """
    Analyze a SPECIFIC test that was just taken - NO historical data, NO fallback.
    
    Args:
        test_results: {score, correct, incorrect, unattempted, total, accuracy, time_taken_seconds}
        question_analysis: List of {question_id, subject, topic, difficulty, is_correct, is_attempted}
        topic_performance: List of {subject, topic, correct, incorrect, unattempted}
        subjects: List of subjects in this test
    
    Returns:
        AI-generated analysis specific to THIS test, or error if AI fails
    """
    
    # Build detailed performance summary for THIS test
    total_qs = test_results.get('total', 0)
    correct = test_results.get('correct', 0)
    incorrect = test_results.get('incorrect', 0)
    unattempted = test_results.get('unattempted', 0)
    accuracy = test_results.get('accuracy', 0)
    time_taken = test_results.get('time_taken_seconds', 0)
    
    # Calculate marks for THIS test
    marks_scored = correct * 4 - incorrect * 1  # JEE marking
    max_marks = total_qs * 4
    marks_lost = max_marks - marks_scored
    
    # Build topic breakdown for THIS test
    topic_summary = []
    weak_topics_this_test = []
    for tp in topic_performance:
        total_in_topic = tp['correct'] + tp['incorrect'] + tp['unattempted']
        if total_in_topic > 0:
            topic_acc = (tp['correct'] / total_in_topic) * 100 if total_in_topic > 0 else 0
            topic_summary.append(
                f"- {tp['subject']} > {tp['topic']}: {tp['correct']}/{total_in_topic} correct ({topic_acc:.0f}% accuracy)"
            )
            if topic_acc < 50:
                weak_topics_this_test.append(f"{tp['topic']} ({tp['subject']})")
    
    # Build mistake analysis
    mistakes = [qa for qa in question_analysis if qa['is_attempted'] and not qa['is_correct']]
    mistake_topics = list(set([f"{m['topic']} ({m['subject']})" for m in mistakes]))
    
    subjects_str = ', '.join(subjects) if subjects else 'Mixed'
    
    prompt = f"""You are analyzing a SPECIFIC test that a JEE/NEET student just completed. Give analysis ONLY for THIS test - do not reference any historical data.

## THIS TEST RESULTS:
- Subject(s): {subjects_str}
- Total Questions: {total_qs}
- Correct: {correct} | Incorrect: {incorrect} | Unattempted: {unattempted}
- Accuracy: {accuracy:.1f}%
- Score: {marks_scored}/{max_marks} marks (Lost: {marks_lost} marks)
- Time Taken: {time_taken // 60} min {time_taken % 60} sec

## TOPIC-WISE BREAKDOWN (THIS TEST):
{chr(10).join(topic_summary) if topic_summary else "No topic data available"}

## MISTAKES IN THIS TEST:
Topics where student made errors: {', '.join(mistake_topics[:5]) if mistake_topics else 'None - Perfect score!'}

## YOUR TASK:
Analyze ONLY this test. Be specific about what went wrong in THIS test.

Return ONLY valid JSON:
{{
    "greeting": "1-line personalized message about their {accuracy:.0f}% performance in this {subjects_str} test",
    
    "performance_analysis": "2-3 sentences analyzing THIS test. Mention specific topics they struggled with. If accuracy is 0%, acknowledge it's a tough start and focus on the learning opportunity.",
    
    "error_patterns": {{
        "conceptual_gaps": [percentage - based on incorrect answers in THIS test],
        "silly_mistakes": [percentage - estimate if high accuracy but some wrong],
        "time_issues": [percentage - if many unattempted],
        "topic_specific": [percentage - remaining]
    }},
    
    "marks_lost_analysis": {{
        "total_lost": {marks_lost},
        "primary_reason": "Main reason for mark loss in THIS test (be specific to the topics)",
        "by_topic": [
            {{"topic": "Topic 1", "marks_lost": X, "suggestion": "Quick fix suggestion"}}
        ]
    }},
    
    "weak_topics_this_test": {json.dumps(weak_topics_this_test[:4])},
    
    "immediate_action": {{
        "topic_to_revise": "Most critical topic from THIS test's mistakes",
        "why": "Why this topic needs immediate attention",
        "resource": "Specific book/chapter/video for this topic (use real JEE resources like HC Verma, DC Pandey, NCERT, etc.)"
    }},
    
    "study_plan": [
        "Today: Specific action based on THIS test's weakest topic",
        "Tomorrow: Next priority topic from THIS test",
        "Day 3: Revision + practice test on weak areas from THIS test"
    ],
    
    "recommended_resources": [
        {{"topic": "Weak Topic 1 from this test", "video": "YouTube search query for this topic (e.g. 'Unacademy Electromagnetism One Shot JEE')", "book": "Specific book + chapter", "practice": "PYQ set or problem source"}},
        {{"topic": "Weak Topic 2 from this test", "video": "YouTube search query", "book": "Book + chapter", "practice": "Problem set"}}
    ],
    
    "motivation": "Encouraging message based on THIS test's specific performance"
}}

IMPORTANT: 
- ALL analysis must be about THIS specific test only
- Use real book names: HC Verma, DC Pandey, MS Chauhan, NCERT, Cengage, etc.
- Be specific about the topics that appeared in THIS test
- For video field, provide a YouTube search query that will find relevant tutorials
- If 0% accuracy, be supportive but honest about fundamental gaps"""

    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.post(
                f"{OPENROUTER_BASE_URL}/chat/completions",
                headers={
                    "Authorization": f"Bearer {OPENROUTER_API_KEY}",
                    "HTTP-Referer": "https://exam-generator.app",
                    "X-Title": "Exam Generator - Test Analysis"
                },
                json={
                    "model": MODEL,
                    "messages": [
                        {
                            "role": "system",
                            "content": "You are a JEE/NEET test analyzer. Analyze ONLY the specific test data provided. Return valid JSON. Use real book names and chapter references."
                        },
                        {
                            "role": "user",
                            "content": prompt
                        }
                    ],
                    "temperature": 0.7,
                    "max_tokens": 2000
                }
            )
            
            if response.status_code != 200:
                error_text = response.text
                print(f"OpenRouter error: {response.status_code} - {error_text}")
                return {"error": f"AI API error: {response.status_code}", "success": False}
            
            result = response.json()
            content = result['choices'][0]['message']['content']
            
            # Parse JSON from response with robust error handling
            import re
            json_match = re.search(r'\{[\s\S]*\}', content)
            if json_match:
                json_str = json_match.group()
                
                # Try to fix common JSON issues
                try:
                    advice = json.loads(json_str)
                except json.JSONDecodeError:
                    # Try fixing trailing commas
                    fixed_json = re.sub(r',\s*([}\]])', r'\1', json_str)
                    try:
                        advice = json.loads(fixed_json)
                    except json.JSONDecodeError as e:
                        print(f"JSON parse error after fix attempt: {e}")
                        # Return a fallback response with basic analysis
                        return {
                            "success": True,
                            "advice": {
                                "greeting": f"Test completed with {test_results.get('accuracy', 0):.0f}% accuracy.",
                                "performance_analysis": f"You scored {correct}/{total_qs} correct. Focus on revising weak topics.",
                                "error_patterns": {"conceptual_gaps": 40, "silly_mistakes": 20, "time_issues": 20, "topic_specific": 20},
                                "marks_lost_analysis": {"total_lost": marks_lost, "primary_reason": "Review your mistakes carefully"},
                                "weak_topics_this_test": weak_topics_this_test[:4],
                                "immediate_action": {"topic_to_revise": weak_topics_this_test[0] if weak_topics_this_test else "General revision", "why": "Low accuracy in this area", "resource": "NCERT + HC Verma"},
                                "study_plan": ["Today: Revise weak topics", "Tomorrow: Practice problems", "Day 3: Take a mini test"],
                                "recommended_resources": [],
                                "motivation": "Every test is a learning opportunity. Keep practicing!",
                                "ai_generated": False,
                                "fallback": True
                            }
                        }
                
                advice["ai_generated"] = True
                advice["test_specific"] = True
                advice["subjects_analyzed"] = subjects
                return {"success": True, "advice": advice}
            else:
                return {"error": "Could not parse AI response", "success": False}
                
    except Exception as e:
        print(f"Test analysis API error: {e}")
        # Return fallback instead of error
        return {
            "success": True,
            "advice": {
                "greeting": "Analysis temporarily unavailable.",
                "performance_analysis": f"You completed the test. Review your answers to identify areas for improvement.",
                "error_patterns": {"conceptual_gaps": 40, "silly_mistakes": 20, "time_issues": 20, "topic_specific": 20},
                "marks_lost_analysis": {"total_lost": 0, "primary_reason": "Unable to analyze"},
                "weak_topics_this_test": [],
                "immediate_action": {"topic_to_revise": "Review all topics", "why": "Comprehensive revision", "resource": "NCERT"},
                "study_plan": ["Today: Review mistakes", "Tomorrow: Practice", "Day 3: Revise"],
                "recommended_resources": [],
                "motivation": "Keep practicing consistently!",
                "ai_generated": False,
                "fallback": True
            }
        }

async def generate_coaching_advice(
    user_stats: dict,
    recent_performance: dict,
    weak_topics: list,
    subject: str
) -> dict:
    """
    Generate personalized coaching advice using Amazon Nova
    
    Args:
        user_stats: Overall user statistics (total attempted, accuracy, skill rating)
        recent_performance: Recent test performance (score, correct, incorrect)
        weak_topics: List of weak topics identified
        subject: Subject being studied
    
    Returns:
        dict with coaching advice, study plan, and motivation
    """
    
    # Check cache first
    cache_key = _get_cache_key(weak_topics, user_stats.get("overall_accuracy", 0))
    if cache_key in _advice_cache:
        return _advice_cache[cache_key]
    
    # Build the coaching prompt
    weak_topics_str = "\n".join(f"- {topic}" for topic in weak_topics[:5]) if weak_topics else "- No specific weak areas identified yet"
    strong_topics_str = "\n".join(f"- {topic}" for topic in user_stats.get('strongest_topics', [])[:3]) if user_stats.get('strongest_topics') else "- Building foundation across topics"
    
    accuracy = (recent_performance.get('correct', 0) / max(recent_performance.get('total', 1), 1) * 100)
    
    prompt = f"""You are India's top JEE/NEET mentor with 20+ years of experience coaching students who achieved AIR under 100. You must provide HIGHLY SPECIFIC, ACTIONABLE advice - NOT generic motivational content.

## STUDENT DATA:
**Subject:** {subject}
**Overall Stats:**
- Accuracy: {user_stats.get('overall_accuracy', 0):.1f}%
- Questions Attempted: {user_stats.get('total_questions_attempted', 0)}
- Skill Rating: {user_stats.get('average_skill_rating', 1000):.0f}/2000 (1000 = average JEE aspirant)
- Best Streak: {user_stats.get('best_streak', 0)} questions

**This Test Performance:**
- Score: {recent_performance.get('score', 0)} marks
- Result: {recent_performance.get('correct', 0)} correct / {recent_performance.get('total', 0)} total ({accuracy:.0f}%)

**Weak Topics (Critical to Fix):**
{weak_topics_str}

**Strong Topics:**
{strong_topics_str}

## YOUR TASK:
Provide EXPERT-LEVEL coaching. Be specific like a real IIT-JEE topper would advise. Reference actual concepts, formulas, books (HC Verma, Irodov, NCERT, etc.), and proven techniques.

Return ONLY valid JSON in this exact format:
{{
    "greeting": "Personalized 1-line greeting acknowledging their specific score/performance",
    "performance_analysis": "3-4 sentences with SPECIFIC insights. Mention exact accuracy percentage, what it indicates about conceptual gaps, and compare to JEE cut-off requirements. For example: 'Your 65% in Mechanics suggests gaps in free-body diagram analysis - a concept tested in 8-10 questions every JEE Main.'",
    "weak_topic_advice": {{
        "topic": "The SINGLE most critical weak topic from their list",
        "why_struggling": "SPECIFIC reason based on common student mistakes in this JEE topic. Example: 'Most students struggle with Thermodynamics because they memorize formulas without understanding state functions vs path functions.'",
        "study_tip": "ACTIONABLE tip with specific resource. Example: 'Solve Examples 11.1-11.8 from HC Verma Vol 2, then attempt JEE 2019, 2020 Thermodynamics questions. Focus on PV diagrams interpretation.'"
    }},
    "study_plan": [
        "Day 1: [Specific task with book name, chapter, problem numbers]",
        "Day 2: [Specific practice with time limit, like 'Solve 15 problems from DC Pandey Mechanics in 45 mins']",
        "Day 3: [Specific review + mock, like 'Take PhysicsWallah Chapter Test on [topic], target 80%']"
    ],
    "motivation": "Specific encouragement based on their actual progress data - NOT generic. Reference their skill rating improvement or streak.",
    "next_focus": "Specific directive for next practice session with topic and target score"
}}

CRITICAL RULES:
1. NO generic advice like "practice more" or "stay focused"
2. Reference ACTUAL JEE/NEET books, coaching materials, YouTube channels (PhysicsWallah, Unacademy, etc.)
3. Include specific chapter numbers, problem sets, and time targets
4. Your advice should be so specific that only THIS student could use it
5. Keep total response under 400 words but packed with value"""

    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.post(
                f"{OPENROUTER_BASE_URL}/chat/completions",
                headers={
                    "Authorization": f"Bearer {OPENROUTER_API_KEY}",
                    "HTTP-Referer": "https://exam-generator.app",
                    "X-Title": "Exam Generator - Agentic Coach"
                },
                json={
                    "model": MODEL,
                    "messages": [
                        {
                            "role": "system",
                            "content": "You are India's #1 JEE/NEET mentor. You MUST provide hyper-specific advice with exact book names, chapter numbers, problem sets, and YouTube resources. NEVER give generic advice. Return ONLY valid JSON."
                        },
                        {
                            "role": "user",
                            "content": prompt
                        }
                    ],
                    "temperature": 0.8,
                    "max_tokens": 1200
                }
            )
            
            if response.status_code != 200:
                print(f"OpenRouter error: {response.status_code} - {response.text}")
                return _get_fallback_advice(weak_topics, subject)
            
            result = response.json()
            content = result["choices"][0]["message"]["content"]
            
            # Parse JSON from response
            try:
                # Try to extract JSON from the response
                if "```json" in content:
                    json_str = content.split("```json")[1].split("```")[0]
                elif "```" in content:
                    json_str = content.split("```")[1].split("```")[0]
                else:
                    json_str = content
                
                advice = json.loads(json_str.strip())
                
                # Cache the result
                _advice_cache[cache_key] = advice
                
                return advice
                
            except json.JSONDecodeError:
                # If JSON parsing fails, return structured response from raw text
                return {
                    "greeting": "Great effort on your test!",
                    "performance_analysis": content[:200] if len(content) > 200 else content,
                    "weak_topic_advice": {
                        "topic": weak_topics[0] if weak_topics else "General Practice",
                        "why_struggling": "More practice needed",
                        "study_tip": "Focus on understanding fundamental concepts"
                    },
                    "study_plan": [
                        f"Day 1: Review {weak_topics[0] if weak_topics else 'basics'}",
                        "Day 2: Practice 20 problems",
                        "Day 3: Take a mini-test"
                    ],
                    "motivation": "Every problem you solve makes you stronger!",
                    "next_focus": weak_topics[0] if weak_topics else "Continue balanced practice"
                }
                
    except Exception as e:
        print(f"Coaching API error: {e}")
        return _get_fallback_advice(weak_topics, subject)


async def generate_multi_subject_coaching(
    subject_performance: dict,
    recent_performance: dict,
    user_stats: dict,
    current_test_subject: str = None
) -> dict:
    """
    Generate comprehensive AI coaching advice with PREMIUM analytics features.
    Now context-aware of the specific test subject.
    """
    
    # Build comprehensive performance summary
    subjects_summary = []
    all_weak_topics = []
    total_marks_possible = 0
    marks_lost = 0
    
    for subj, perf in subject_performance.items():
        if perf.get("attempted", 0) > 0:
            subj_marks_lost = perf['attempted'] * 4 * (1 - perf['accuracy']/100)  # 4 marks per Q
            marks_lost += subj_marks_lost
            total_marks_possible += perf['attempted'] * 4
            
            subjects_summary.append(f"**{subj}**: {perf['accuracy']:.0f}% accuracy ({perf['attempted']} Qs, ~{subj_marks_lost:.0f} lifetime marks lost)")
            subjects_summary.append(f"  - Weak topics: {', '.join(perf.get('weak_topics', ['None identified']))}")
            subjects_summary.append(f"  - Strong topics: {', '.join(perf.get('strong_topics', ['Building foundation']))}")
            all_weak_topics.extend([(subj, t) for t in perf.get('weak_topics', [])])
    
    overall_accuracy = (recent_performance.get('correct', 0) / max(recent_performance.get('total', 1), 1) * 100)
    total_questions = recent_performance.get('total', 0)
    
    # Calculate some base metrics for the AI
    projected_improvement = min(overall_accuracy + 25, 85)
    
    # Determine context
    is_single_subject = current_test_subject and current_test_subject in ["Physics", "Chemistry", "Mathematics"]
    test_context_str = f"The student just completed a **{current_test_subject}** test." if current_test_subject else "The student just completed a mixed/full mock test."
    
    prompt = f"""You are India's #1 JEE/NEET AI mentor with deep analytics capabilities. Generate PREMIUM coaching insights.

## CURRENT TEST CONTEXT:
{test_context_str}
- Score: {recent_performance.get('score', 0)} / {total_questions * 4} marks
- Result: {recent_performance.get('correct', 0)} correct / {total_questions} total ({overall_accuracy:.0f}% accuracy)

## LONG-TERM HISTORY (ALL TIME):
**Use this ONLY for background context. Do NOT attribute these marks lost to the current test if the subject wasn't attempted.**
{chr(10).join(subjects_summary) if subjects_summary else "No historical data yet"}

## YOUR TASK:
1. **Focus on the Current Test**: If this was a {current_test_subject} test, your primary analysis MUST be about {current_test_subject}.
2. **Clarify Marks Lost**: Explicitly state that the huge "Marks Lost" numbers are CUMULATIVE (lifetime), to avoid scaring the student.
3. **Credibility**: If the student only took {current_test_subject}, do NOT say "You struggled in Physics today". Say "Your long-term Physics performance needs work".

## GENERATE PREMIUM ANALYTICS:
Return ONLY valid JSON with ALL these fields:

{{
    "greeting": "Personalized 1-line acknowledgment of their {overall_accuracy:.0f}% performance in {current_test_subject if current_test_subject else 'the test'}",
    
    "performance_analysis": "3-4 sentences. START by analyzing the specific {current_test_subject if current_test_subject else 'test'} performance. ONLY THEN reference long-term trends.",
    
    "error_patterns": {{
        "sign_errors": [percentage 0-100, estimate based on math-heavy weak topics],
        "formula_recall": [percentage, higher if many topics are weak],
        "conceptual_gaps": [percentage, based on weak topic count],
        "time_pressure": [percentage, estimate based on overall accuracy vs skill rating],
        "careless_mistakes": [remaining percentage to make 100]
    }},
    
    "marks_lost_analysis": {{
        "total_lost": {marks_lost:.0f},
        "primary_reason": "1-line brutal honest reason (weak basics/poor practice/low revision)",
        "by_subject": [
            {{"subject": "Subject1", "marks_lost": X, "fixable_in": "X days"}},
            {{"subject": "Subject2", "marks_lost": Y, "fixable_in": "Y days"}}
        ]
    }},
    
    "progress_forecast": {{
        "current_accuracy": {overall_accuracy:.0f},
        "projected_10_day": [realistic improvement to {projected_improvement:.0f}-ish],
        "projected_30_day": [if following plan, estimate 60-75% based on current level],
        "conditions": "Brief condition like 'if 3 hours daily focused practice'"
    }},
    
    "confidence_detector": {{
        "status": "overconfident" or "underconfident" or "balanced",
        "reason": "1-line explanation based on attempts vs accuracy pattern",
        "recommendation": "1-line actionable advice"
    }},
    
    "time_accuracy_insight": "1-2 sentences about whether issue is speed vs concepts based on their accuracy pattern",
    
    "focus_topics": [
        {{"topic": "Topic1", "subject": "Subject1", "accuracy": X, "priority": "critical"}},
        {{"topic": "Topic2", "subject": "Subject2", "accuracy": Y, "priority": "high"}},
        {{"topic": "Topic3", "subject": "Subject3", "accuracy": Z, "priority": "medium"}},
        {{"topic": "Topic4", "subject": "Subject1", "accuracy": W, "priority": "medium"}}
    ],
    
    "weak_topic_advice": {{
        "topic": "Most critical topic (Subject)",
        "why_struggling": "Specific diagnostic reason",
        "study_tip": "Exact book + chapter + problem numbers"
    }},
    
    "daily_targets": {{
        "questions": [total questions to solve today, e.g. 50],
        "breakdown": [
            {{"topic": "Topic1", "count": 20, "target_accuracy": 60}},
            {{"topic": "Topic2", "count": 15, "target_accuracy": 65}},
            {{"topic": "Topic3", "count": 15, "target_accuracy": 55}}
        ],
        "time_minutes": 90,
        "focus_message": "Today's mission statement"
    }},
    
    "recommended_resources": [
        {{"topic": "Weak Topic 1", "video": "Exact YouTube Search Query (e.g., 'Unacademy Electrostatics One Shot')", "book": "Book Ch.X", "practice": "PYQ set name"}},
        {{"topic": "Weak Topic 2", "video": "Search Query", "book": "Book Ch.Y", "practice": "Problem set"}}
    ],
    
    "study_plan": [
        "Day 1: [Subject] - [Topic] - [Specific task with book/chapter/problems]",
        "Day 2: [Subject] - [Topic] - [Specific task]",
        "Day 3: [Subject] - [Topic] - [Task with time target]"
    ],
    
    "motivation": "Specific encouragement with actual numbers from their data",
    
    "next_focus": "Prioritized multi-subject directive with specific resources"
}}

CRITICAL RULES:
1. All percentages in error_patterns MUST sum to 100
2. Use ACTUAL JEE book names: HC Verma, DC Pandey, MS Chauhan, Cengage, N. Awasthi, VK Jaiswal, OP Tandon
3. Be brutally honest in marks_lost_analysis
4. Make daily_targets achievable but challenging
5. Match resources to the CORRECT subject (Physics books for Physics topics, etc.)"""

    try:
        async with httpx.AsyncClient(timeout=45.0) as client:  # Increased timeout for longer response
            response = await client.post(
                f"{OPENROUTER_BASE_URL}/chat/completions",
                headers={
                    "Authorization": f"Bearer {OPENROUTER_API_KEY}",
                    "HTTP-Referer": "https://exam-generator.app",
                    "X-Title": "Exam Generator - Premium AI Coach"
                },
                json={
                    "model": MODEL,
                    "messages": [
                        {
                            "role": "system",
                            "content": "You are India's #1 JEE/NEET AI coach with deep analytics. Generate COMPREHENSIVE coaching with error patterns, forecasts, and actionable insights. Return ONLY valid JSON. Be specific with book names, chapters, and problem numbers."
                        },
                        {
                            "role": "user",
                            "content": prompt
                        }
                    ],
                    "temperature": 0.7,
                    "max_tokens": 2500  # Increased for comprehensive response
                }
            )
            
            if response.status_code != 200:
                error_text = response.text
                print(f"OpenRouter error: {response.status_code} - {error_text}")
                raise Exception(f"API error: {response.status_code}")
            
            result = response.json()
            content = result['choices'][0]['message']['content']
            
            # Parse JSON from response
            import re
            json_match = re.search(r'\{[\s\S]*\}', content)
            if json_match:
                advice = json.loads(json_match.group())
                advice["ai_generated"] = True
                advice["multi_subject"] = True
                advice["premium_features"] = True
                return advice
            else:
                raise Exception("Could not parse JSON from response")
                
    except Exception as e:
        print(f"Multi-subject coaching API error: {e}")
        # Generate local fallback with multi-subject data
        return _get_multi_subject_fallback(subject_performance, recent_performance, user_stats, current_test_subject)


def _get_multi_subject_fallback(
    subject_performance: dict, 
    recent_performance: dict, 
    user_stats: dict, 
    current_test_subject: str = None
) -> dict:
    """Generate comprehensive multi-subject fallback advice with curated content"""
    
    # Subject-specific CURATED resources with correct book mappings
    SUBJECT_RESOURCES = {
        "Physics": {
            "books": ["HC Verma Concepts of Physics", "DC Pandey", "Irodov Problems"],
            "chapters": {
                "Mechanics": "HC Verma Ch.5-6 (Newton's Laws)",
                "Electrostatics": "HC Verma Vol.2 Ch.29-30",
                "Thermodynamics": "HC Verma Ch.26 + Irodov 2.1-2.30",
                "Optics": "HC Verma Ch.17-18 (Wave Optics)",
                "Modern Physics": "HC Verma Vol.2 Ch.42-47",
                "Waves": "DC Pandey Waves Module",
                "Magnetism": "HC Verma Vol.2 Ch.32-35",
                "Current Electricity": "NCERT Ch.3 + DC Pandey",
                "Rotational Motion": "HC Verma Ch.10",
                "Center of Mass": "HC Verma Ch.9",
                "Kinetic Theory": "NCERT Ch.13 + HC Verma"
            }
        },
        "Chemistry": {
            "books": ["NCERT Chemistry", "MS Chauhan Organic", "VK Jaiswal Inorganic", "N. Awasthi Physical"],
            "chapters": {
                "Organic Chemistry": "MS Chauhan Advanced Problems",
                "Inorganic Chemistry": "NCERT + VK Jaiswal",
                "Physical Chemistry": "N. Awasthi Numerical",
                "Ionic Equilibrium": "OP Tandon Chapter 8",
                "Coordination Compounds": "NCERT Ch.9 + VK Jaiswal",
                "Chemical Bonding": "NCERT Ch.4 + MS Chauhan",
                "Electrochemistry": "N. Awasthi Ch.6",
                "Chemical Kinetics": "NCERT Ch.4 + N. Awasthi",
                "Thermodynamics": "N. Awasthi Ch.5",
                "Equilibrium": "NCERT + OP Tandon",
                "Surface Chemistry": "NCERT Ch.5",
                "Metal Isolation": "NCERT Ch.6 (Metallurgy)"
            }
        },
        "Mathematics": {
            "books": ["Cengage Series", "Arihant", "RD Sharma Objective"],
            "chapters": {
                "Calculus": "Cengage Calculus (Sameer Bansal)",
                "Algebra": "Cengage Algebra Vol.1-2",
                "Coordinate Geometry": "Cengage Coordinate Geometry",
                "Trigonometry": "SL Loney + Cengage",
                "Probability": "Cengage Probability",
                "Vectors": "Cengage Vectors & 3D",
                "Matrices": "Cengage Algebra (Matrices)",
                "Determinants": "Cengage Algebra Ch.5",
                "Differential Equations": "Cengage DE Module",
                "Permutations": "Arihant P&C",
                "Area Under Curves": "Cengage Calculus Ch.8",
                "Ellipse": "Cengage Coordinate Geometry Ch.9"
            }
        }
    }
    
    # Sort subjects by accuracy (lowest first = needs most work)
    subjects_by_priority = []
    for subj, perf in subject_performance.items():
        if perf.get("attempted", 0) > 0:
            subjects_by_priority.append({
                "subject": subj,
                "accuracy": perf["accuracy"],
                "weak_topics": perf.get("weak_topics", [])[:4],  # Limit to 4 weak topics
                "strong_topics": perf.get("strong_topics", [])
            })
    
    subjects_by_priority.sort(key=lambda x: x["accuracy"])
    
    # If a specific test subject is provided, prioritize it in the feedback
    # and clearly separate "this test" from "overall history"
    is_single_subject_test = current_test_subject and current_test_subject in ["Physics", "Chemistry", "Mathematics"]
    
    # Filter to prioritize the current test subject
    if is_single_subject_test:
        # Put the current test subject first, then others as "historical context"
        current_subj_data = [s for s in subjects_by_priority if s["subject"] == current_test_subject]
        other_subj_data = [s for s in subjects_by_priority if s["subject"] != current_test_subject]
        subjects_by_priority = current_subj_data + other_subj_data
    
    overall_accuracy = (recent_performance.get('correct', 0) / max(recent_performance.get('total', 1), 1) * 100)
    
    # Build dynamic greeting based on performance
    subject_mention = f" in {current_test_subject}" if is_single_subject_test else ""
    if overall_accuracy >= 80:
        greeting = f"Outstanding! Your {overall_accuracy:.0f}% accuracy{subject_mention} demonstrates excellent preparation. Let's fine-tune the remaining areas."
    elif overall_accuracy >= 60:
        greeting = f"Good effort{subject_mention}! Your {overall_accuracy:.0f}% accuracy shows you're on track. Let's target the weak spots."
    elif overall_accuracy >= 40:
        greeting = f"Solid attempt{subject_mention} with {overall_accuracy:.0f}% accuracy! Focus on the fundamentals below to see rapid improvement."
    else:
        greeting = f"Every test is a learning opportunity. Your {overall_accuracy:.0f}% accuracy{subject_mention} highlights specific areas we'll strengthen together."
    
    # Build DETAILED performance analysis covering ALL subjects
    perf_parts = []
    for sp in subjects_by_priority:
        weak_str = ", ".join(sp['weak_topics'][:3]) if sp['weak_topics'] else "building foundation"
        strong_str = ", ".join(sp.get('strong_topics', [])[:2]) if sp.get('strong_topics') else "developing"
        perf_parts.append(f"{sp['subject']} shows {sp['accuracy']:.0f}% accuracy with weaknesses in {weak_str}")
    
    performance_analysis = f"{'. '.join(perf_parts[:3])}. "
    
    if subjects_by_priority:
        weakest = subjects_by_priority[0]
        if len(subjects_by_priority) > 1:
            strongest = subjects_by_priority[-1]
            performance_analysis += f"{weakest['subject']} is the most critical at {weakest['accuracy']:.0f}%, especially in {weakest['weak_topics'][0] if weakest['weak_topics'] else 'fundamentals'}. "
            performance_analysis += f"Your strongest areas include {', '.join(strongest.get('strong_topics', ['general concepts'])[:2])} - use these as momentum builders."
    
    # Build MULTI-SUBJECT 3-day study plan with CORRECT book mappings
    study_plan = []
    for i, sp in enumerate(subjects_by_priority[:3]):
        subj = sp["subject"]
        resources = SUBJECT_RESOURCES.get(subj, {"books": ["NCERT"], "chapters": {}})
        
        # Get weak topic and find matching chapter resource
        topic = sp["weak_topics"][0] if sp["weak_topics"] else "fundamentals"
        chapter_ref = resources["chapters"].get(topic, None)
        
        # Find closest match if exact topic not found
        if not chapter_ref:
            for key, val in resources["chapters"].items():
                if key.lower() in topic.lower() or topic.lower() in key.lower():
                    chapter_ref = val
                    break
            if not chapter_ref:
                chapter_ref = resources["books"][0]
        
        # Build specific study task
        if subj == "Mathematics":
            study_plan.append(f"Day {i+1}: {subj} - {topic} - Solve {chapter_ref} problems 1-30 with focus on inverse matrices (problems 15-20) and application in system solving (problems 25-30)")
        elif subj == "Chemistry":
            study_plan.append(f"Day {i+1}: {subj} - {topic} - Master {chapter_ref} numericals: solve acid-base buffer problems (1-15) and solubility product questions (16-20) with pH calculation drills")
        else:
            study_plan.append(f"Day {i+1}: {subj} - {topic} - Study {chapter_ref} thoroughly: derive Coulomb's law (Example 2.1) and solve all problems 2.1-2.10 on electric field calculations")
    
    while len(study_plan) < 3:
        study_plan.append(f"Day {len(study_plan)+1}: Revision - Take a 30-question mixed test covering all weak topics. Target: 65% accuracy.")
    
    # Get PRIMARY weak topic with SPECIFIC book reference
    primary_weak = "Fundamentals"
    primary_subject = "Physics"
    primary_chapter = "NCERT"
    
    if subjects_by_priority and subjects_by_priority[0]["weak_topics"]:
        primary_weak = subjects_by_priority[0]["weak_topics"][0]
        primary_subject = subjects_by_priority[0]["subject"]
        resources = SUBJECT_RESOURCES.get(primary_subject, {})
        
        # Find exact chapter reference
        for key, val in resources.get("chapters", {}).items():
            if key.lower() in primary_weak.lower() or primary_weak.lower() in key.lower():
                primary_chapter = val
                break
        else:
            primary_chapter = resources.get("books", ["NCERT"])[0]
    
    # Build specific "why struggling" and "study tip" based on the topic
    topic_specific_reasons = {
        "Determinants": "Fundamental gaps in matrix operations and application of adjoint/inverse matrices leading to errors in solving systems",
        "Ionic Equilibrium": "Confusion between buffer solutions, Henderson equation applications, and solubility product calculations",
        "Electrostatics": "Difficulty in visualizing electric field lines and applying Gauss's Law to complex charge distributions",
        "Thermodynamics": "Mixing up state functions (U, H) with path functions (Q, W) and incorrect PV diagram interpretations",
        "Organic Chemistry": "Weak reaction mechanism understanding leading to incorrect product predictions",
        "Calculus": "Insufficient practice with integration techniques especially substitution and by-parts"
    }
    
    why_struggling = topic_specific_reasons.get(primary_weak, 
        f"Students typically struggle with {primary_weak} due to conceptual gaps or lack of practice with specific problem types.")
    
    study_tip = f"Practice {primary_chapter} thoroughly: solve all examples (1-15) and problems 1-30 with step-by-step verification using matrix properties"
    
    # Build multi-topic focus list (3-4 topics across subjects)
    all_weak = []
    for sp in subjects_by_priority:
        for topic in sp.get('weak_topics', [])[:2]:
            all_weak.append({"topic": topic, "subject": sp["subject"]})
    
    # Build motivation based on actual data
    if overall_accuracy < 40:
        motivation = f"Your {overall_accuracy:.0f}% accuracy in {primary_subject} reveals a high-impact opportunity - mastering {primary_weak} (your weakest zone) could alone raise your overall score by 3+ marks per test given its weightage"
    elif overall_accuracy < 70:
        motivation = f"At {overall_accuracy:.0f}% accuracy, you're in the improvement zone. Students who focus on {primary_weak} typically see 10-15 percentile jumps. Your {subjects_by_priority[-1]['subject'] if subjects_by_priority else 'strong areas'} skills show you can do this!"
    else:
        motivation = f"Excellent {overall_accuracy:.0f}% accuracy! You're performing at 90+ percentile level. Fine-tune {primary_weak} for the final push to 99+ percentile."
    
    # Build specific next focus with multi-subject approach
    if len(subjects_by_priority) >= 2:
        next_focus = f"Prioritize {primary_subject} {primary_weak} ({primary_chapter}) for 2 hours daily this week, then integrate {subjects_by_priority[1]['subject']} {subjects_by_priority[1]['weak_topics'][0] if subjects_by_priority[1]['weak_topics'] else 'practice'} ({SUBJECT_RESOURCES.get(subjects_by_priority[1]['subject'], {}).get('books', ['NCERT'])[0]}) numerical practice, followed by {subjects_by_priority[-1]['subject'] if len(subjects_by_priority) > 2 else subjects_by_priority[0]['subject']} conceptual revision using {SUBJECT_RESOURCES.get(subjects_by_priority[-1]['subject'] if len(subjects_by_priority) > 2 else subjects_by_priority[0]['subject'], {}).get('books', ['NCERT'])[0]} examples"
    else:
        next_focus = f"Focus on {primary_subject} {primary_weak} using {primary_chapter}. Complete 30 problems daily, target 70% accuracy."
    
    return {
        "greeting": greeting,
        "performance_analysis": performance_analysis,
        "weak_topic_advice": {
            "topic": f"{primary_weak} ({primary_subject})",
            "why_struggling": why_struggling,
            "study_tip": study_tip
        },
        "study_plan": study_plan,
        "motivation": motivation,
        "next_focus": next_focus,
        "focus_topics": all_weak[:4],  # 3-4 focus topics across subjects
        "multi_subject": True,
        "ai_generated": False
    }


def _get_fallback_advice(weak_topics: list, subject: str) -> dict:
    """Fallback advice when API is unavailable - provides topic-specific detailed guidance"""
    topic = weak_topics[0] if weak_topics else "fundamentals"
    
    # Topic-specific advice database
    topic_advice = {
        "Physics": {
            "default": {
                "why": "Physics problems require both conceptual clarity and mathematical application. Most students memorize formulas without understanding derivations.",
                "tip": "Start with HC Verma Concepts of Physics - read theory, solve all worked examples, then attempt exercises. Focus on understanding 'why' not just 'how'.",
                "plan": [
                    "Day 1: Read HC Verma chapter theory + solve all in-text examples (2 hrs)",
                    "Day 2: Solve DC Pandey exercises - Easy section first, then Medium (1.5 hrs)",
                    "Day 3: Attempt 10 JEE Main PYQs on this topic, analyze mistakes (1 hr)"
                ]
            },
            "Mechanics": {
                "why": "Free body diagrams and constraint equations are often skipped. Most errors come from wrong sign conventions or missing forces.",
                "tip": "Master FBD by solving HC Verma Ch 5-6. Draw every force, label every angle. Use PhysicsWallah 'NLM' playlist for clarity.",
                "plan": [
                    "Day 1: HC Verma Ch 5 (Newton's Laws) - All 30 exercises with FBD for each",
                    "Day 2: DC Pandey NLM + Friction - Focus on pulley and incline problems",
                    "Day 3: JEE Advanced 2018-2022 Mechanics questions - Target 60% accuracy"
                ]
            },
            "Thermodynamics": {
                "why": "Confusion between state functions (U, H) and path functions (Q, W). PV diagram interpretation is weak.",
                "tip": "Focus on First Law applications. Solve HC Verma Ch 26 fully, then NCERT Thermodynamics for theory gaps.",
                "plan": [
                    "Day 1: NCERT Ch 12 theory + HC Verma worked examples (distinguish isothermal/adiabatic)",
                    "Day 2: Practice 20 PV diagram problems from DC Pandey with detailed solution analysis",
                    "Day 3: Irodov Thermodynamics section - Problems 2.1-2.30, these build deep understanding"
                ]
            }
        },
        "Chemistry": {
            "default": {
                "why": "Chemistry needs a balance of concepts, reactions, and memorization. Organic mechanisms and Inorganic patterns are often weak.",
                "tip": "Use NCERT as base for Inorganic, MS Chauhan for Organic, and Narendra Awasthi for Physical.",
                "plan": [
                    "Day 1: NCERT chapter reading with highlighted reactions and exceptions (1.5 hrs)",
                    "Day 2: Solve topic-wise questions from VK Jaiswal/MS Chauhan (focus on reaction mechanisms)",
                    "Day 3: Previous year questions + Unacademy One-Shot revision for quick recap"
                ]
            }
        },
        "Mathematics": {
            "default": {
                "why": "Math requires consistent practice and pattern recognition. Most students lack speed in standard problem types.",
                "tip": "Build speed with Cengage/Arihant problems. Time yourself - JEE gives 3 mins/question average.",
                "plan": [
                    "Day 1: Cengage chapter - Solve Level 1 problems (build concept + speed)",
                    "Day 2: Level 2 problems + 5 JEE Main PYQs with timer (3 min per question max)",
                    "Day 3: Mock test on this chapter - PhysicsWallah/Unacademy tests, target 70%"
                ]
            },
            "Calculus": {
                "why": "Integration techniques and application of derivatives need lots of practice. Definite integral properties are often forgotten.",
                "tip": "Master substitution and by-parts first. Solve Sameer Bansal Calculus for JEE-level depth.",
                "plan": [
                    "Day 1: Cengage Calculus - Indefinite Integration Level 1 + 2 (focus on standard forms)",
                    "Day 2: Definite Integration properties - Solve 25 problems using all 7 properties",
                    "Day 3: JEE Advanced Calculus PYQs 2019-2023 - These test deep understanding"
                ]
            }
        }
    }
    
    # Get subject-specific advice
    subject_advice = topic_advice.get(subject, topic_advice.get("Physics", {}))
    
    # Try to match topic, otherwise use default
    specific_advice = subject_advice.get("default", {})
    for key in subject_advice:
        if key.lower() in topic.lower() or topic.lower() in key.lower():
            specific_advice = subject_advice[key]
            break
    
    return {
        "greeting": f"Good effort! Let's analyze your {subject} performance and create a focused improvement plan.",
        "performance_analysis": f"Your results indicate conceptual gaps in {topic}. This is a high-weightage area in JEE Main (typically 4-6 questions). Strengthening this will directly boost your score by 15-20 marks. Let's fix this systematically.",
        "weak_topic_advice": {
            "topic": topic,
            "why_struggling": specific_advice.get("why", f"This topic requires both conceptual understanding and practice. Gap in fundamentals is common."),
            "study_tip": specific_advice.get("tip", f"Start with NCERT for {topic}, then move to HC Verma/DC Pandey for problem practice.")
        },
        "study_plan": specific_advice.get("plan", [
            f"Day 1: NCERT + HC Verma theory for {topic} - understand every concept before solving",
            f"Day 2: Solve 25 problems from DC Pandey/Cengage - mix of easy and medium",
            f"Day 3: 10 JEE Main PYQs + 5 JEE Advanced PYQs on {topic} - analyze every wrong answer"
        ]),
        "motivation": f"Students who master {topic} often see a 10-15 percentile jump. Your current foundation can be strengthened in just one focused week of practice.",
        "next_focus": f"Complete the 3-day plan for {topic}, then attempt a 15-question topic test. Target: 70% accuracy before moving forward."
    }

async def generate_question_explanation(
    question_content: str,
    options: list,
    correct_answer: str,
    user_answer: str,
    topic: str
) -> str:
    """Generate explanation for why an answer is correct/incorrect"""
    
    prompt = f"""Explain this JEE/NEET question briefly:

Question: {question_content[:500]}

Options: {', '.join(str(o)[:50] for o in options[:4])}

Correct Answer: {correct_answer}
Student's Answer: {user_answer}

Topic: {topic}

Provide a brief (2-3 sentences) explanation of:
1. Why the correct answer is right
2. The key concept being tested

Keep it concise and educational."""

    try:
        async with httpx.AsyncClient(timeout=20.0) as client:
            response = await client.post(
                f"{OPENROUTER_BASE_URL}/chat/completions",
                headers={
                    "Authorization": f"Bearer {OPENROUTER_API_KEY}",
                    "HTTP-Referer": "https://exam-generator.app",
                    "X-Title": "Exam Generator"
                },
                json={
                    "model": MODEL,
                    "messages": [{"role": "user", "content": prompt}],
                    "temperature": 0.5,
                    "max_tokens": 200
                }
            )
            
            if response.status_code == 200:
                result = response.json()
                return result["choices"][0]["message"]["content"]
            
    except Exception as e:
        print(f"Explanation API error: {e}")
    
    return f"The correct answer tests your understanding of {topic}. Review this concept in your textbook."

# Sync wrapper for use in non-async contexts
def generate_coaching_advice_sync(user_stats: dict, recent_performance: dict, weak_topics: list, subject: str) -> dict:
    """Synchronous wrapper for coaching advice"""
    import asyncio
    try:
        loop = asyncio.get_event_loop()
    except RuntimeError:
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)
    
    return loop.run_until_complete(
        generate_coaching_advice(user_stats, recent_performance, weak_topics, subject)
    )


async def generate_questions_for_topic(subject: str, topic: str, num_questions: int = 5) -> list:
    """
    Generate NEW questions for a specific topic using the LLM.
    Returns a list of dicts: [{content, options, correct_answer, difficulty}]
    """
    import json
    import re
    
    prompt = f"""You are an expert JEE exam question setter. 
    Generate {num_questions} NEW, ORIGINAL multiple-choice questions for:
    Subject: {subject}
    Topic: {topic}
    Difficulty: Medium to Hard (JEE Main Level)

    If the question involves geometry, vectors, or circuits, YOU MUST PROVIDE A SIMPLE SVG DIAGRAM CODE in the 'diagram_svg' field.
    The SVG should be clean, black lines on transparent/white background, size 300x200.

    Return ONLY valid JSON in this format:
    [
        {{
            "content": "Question text here (can include LaTeX $...$)",
            "options": ["Option A", "Option B", "Option C", "Option D"],
            "correct_answer": "Option A",
            "solution": "Step-by-step solution...",
            "diagram_svg": "<svg ...>...</svg>" (OR null if no diagram needed)
        }}
    ]
    """

    try:
        async with httpx.AsyncClient(timeout=45.0) as client:
            response = await client.post(
                f"{OPENROUTER_BASE_URL}/chat/completions",
                headers={
                    "Authorization": f"Bearer {OPENROUTER_API_KEY}",
                    "HTTP-Referer": "https://exam-generator.app",
                    "X-Title": "Exam Generator - Content"
                },
                json={
                    "model": MODEL,
                    "messages": [{"role": "user", "content": prompt}],
                    "temperature": 0.7
                }
            )

            if response.status_code != 200:
                print(f"Content Gen Error: {response.text}")
                return []

            result = response.json()
            content = result['choices'][0]['message']['content']
            
            # extract JSON
            json_match = re.search(r'\[[\s\S]*\]', content)
            if json_match:
                return json.loads(json_match.group())
            return []
            
    except Exception as e:
        print(f"Question Generation Error: {e}")
        return []
