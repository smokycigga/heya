"""
Autonomous Agent - Level 3
Implements Multi-Agent Collaboration (The "Faculty" Model)
1. AnalystAgent: Diagnostics
2. CuratorAgent: Content Generation
3. StudyDirector: Orchestrator
"""

from sqlalchemy.orm import Session
from datetime import datetime, timedelta, date
import models
import personalization
from database import SessionLocal

import os

# Groq Configuration
GROQ_API_KEY = os.getenv("GROQ_API_KEY", "gsk_...")
GROQ_BASE_URL = "https://api.groq.com/openai/v1"
MODEL = "meta-llama/llama-4-scout-17b-16e-instruct"

# ============================================================================
# AGENT 1: THE ANALYST (Diagnostics)
# ============================================================================
class AnalystAgent:
    """
    Analyzes user performance data to identify specific learning needs.
    Outputs a structured 'Patient Report'.
    """
    def __init__(self, db: Session, user_id: int):
        self.db = db
        self.user_id = user_id
    
    def diagnose(self) -> dict:
        """
        Run diagnostics on the user.
        Returns: {
            "status": "critical"|"normal"|"advanced",
            "focus_topic": str,
            "focus_subject": str,
            "reason": str,
            "recommended_action": "drill"|"mix"|"rest"
        }
        """
        stats = personalization.get_user_stats(self.db, self.user_id)
        
        # 1. Check for inactivity (if we had last_login) or just assume daily check
        # For now, base it on Mastery
        
        weakest = stats.get('weakest_topics', [])
        
        if not weakest:
            return {
                "status": "normal",
                "focus_topic": None,
                "focus_subject": "All",
                "reason": "Balanced profile or new user",
                "recommended_action": "mix"
            }
            
        target_topic = weakest[0]
        
        # Find subject for this topic
        m = self.db.query(models.UserMastery).filter(
             models.UserMastery.user_id == self.user_id,
             models.UserMastery.topic == target_topic
        ).first()
        
        subject = m.subject if m else "Physics" # Default
        
        # Determine status based on skill
        skill = m.skill_rating if m else 1000
        
        if skill < 900:
            status = "critical"
            action = "drill" # Deep focus
            reason = f"Skill rating in {target_topic} is below 900."
        elif skill > 1200:
            status = "advanced"
            action = "challenge"
            reason = f"Strong performance in {target_topic}, time to challenge."
        else:
            status = "normal"
            action = "drill"
            reason = f"Regular practice needed for {target_topic}."
            
        return {
            "status": status,
            "focus_topic": target_topic,
            "focus_subject": subject,
            "reason": reason,
            "recommended_action": action
        }


# ============================================================================
# AGENT 2: THE CURATOR (Content)
# ============================================================================
class CuratorAgent:
    """
    Takes a diagnostic report and curates/generates specific content.
    """
    def __init__(self, db: Session, user_id: int):
        self.db = db
        self.user_id = user_id
        
    def check_content_availability(self, subject: str, topic: str) -> int:
        """Check how many questions exist for this topic"""
        count = self.db.query(models.Question).filter(
            models.Question.subject == subject,
            models.Question.topic == topic
        ).count()
        return count

    def curator_logic(self, report: dict, available_q_count: int) -> dict:
        """
        Determines the task details. Now separated from execution for better flow control.
        """
        action = report["recommended_action"]
        topic = report["focus_topic"]
        subject = report["focus_subject"]
        
        if action == "mix":
            return {
                "title": "Daily Mixed Marathon",
                "desc": "Keep your streak alive! 15 mixed questions from your syllabus.",
                "subject": subject,
                "topic": topic,
                "target_count": 15,
                "difficulty": "Medium"
            }
        elif action == "drill":
            return {
                "title": f"Daily Drill: {topic}",
                "desc": f"Targeted practice for {topic}. {report['reason']}",
                "subject": subject,
                "topic": topic,
                "target_count": 15,
                "difficulty": "Medium"
            }
        elif action == "challenge":
            return {
                "title": f"Advanced Challenge: {topic}",
                "desc": f"Mastery level detected! Hard problems only for {topic}.",
                "subject": subject,
                "topic": topic,
                "target_count": 10,
                "difficulty": "Hard"
            }
        return {}

    def finalize_task_plan(self, plan: dict) -> dict:
        """
        Fetches questions and finalizes the task dictionary.
        """
        questions = personalization.get_adaptive_questions(
            self.db, self.user_id, plan["subject"], plan["target_count"]
        )
        
        # Fallback: If adaptive search returned nothing, try ANY questions for this subject
        if not questions:
            print(f"  [Curator] Warning: Adaptive search yielded 0 questions for {plan['subject']}. Trying random fallback.")
            import models
            questions = self.db.query(models.Question).filter(
                models.Question.subject == plan["subject"]
            ).limit(plan["target_count"]).all()

        if not questions:
            print(f"  [Curator] Error: No questions available for {plan['subject']} at all.")
            return None
        
        q_ids = [str(q.id) for q in questions]
        
        # Level 6: Generate Personal Voice Script
        voice_script = self._generate_voice_script(plan)

        return {
            "title": plan["title"],
            "description": f"{plan['desc']} [QIDS:{','.join(q_ids)}]",
            "subject": plan["subject"],
            "topic": plan["topic"],
            "task_type": "Test",
            "priority": "High",
            "voice_script": voice_script
        }

    def _generate_voice_script(self, plan: dict) -> str:
        """Generates a natural language script for the TTS engine"""
        greeting = "Hello!"
        reason = "Let's practice."
        
        if "Drill" in plan["title"]:
            greeting = f"Good morning! I've prepared a focused drill on {plan['topic']} for you."
            reason = "We need to strengthen this area to boost your skill rating above 900."
        elif "Challenge" in plan["title"]:
            greeting = f"Welcome back! You are doing great in {plan['topic']}."
            reason = "I've selected some hard problems to push your limits today."
        elif "Marathon" in plan["title"]:
            greeting = "Ready for a workout?"
            reason = "Let's keep your streak alive with a mixed review."
            
        return f"{greeting} {reason} There are {plan['target_count']} questions waiting. Let's begin!"

# ============================================================================
# AGENT 4: THE RESEARCHER (Level 4 - External Autonomy)
# ============================================================================
class ResearcherAgent:
    """
    Scans the Knowledge Base for gaps and proactively generates new content 
    using External Tools (LLM) to fill those gaps.
    """
    def __init__(self, db: Session):
        self.db = db
        
    async def fill_knowledge_gap(self, subject: str, topic: str, needed: int):
        import agentic_coach
        import json
        
        print(f"  [Researcher] 🔬 Gap detected in {subject}-{topic}. Generating {needed} new problems...")
        
        try:
            # Generate 5 questions at a time max to be safe/stable
            count = min(needed, 5)
            new_questions_data = await agentic_coach.generate_questions_for_topic(subject, topic, count)
            
            created_count = 0
            for q_data in new_questions_data:
                # Basic validation
                if not q_data.get("content") or not q_data.get("options"):
                    continue
                    
                q = models.Question(
                    subject=subject,
                    topic=topic,
                    subtopic=topic,
                    content=q_data.get("content"),
                    options=json.dumps(q_data.get("options")),
                    correct_answer=q_data.get("correct_answer"),
                    difficulty="Medium", 
                    question_type="single_correct",
                    source="AI_Researcher_v1",
                    tags=json.dumps(["ai_generated", "level_4_agent"]),
                    diagram_svg=q_data.get("diagram_svg") # Level 5 Feature
                )
                self.db.add(q)
                created_count += 1
            
            self.db.commit()
            print(f"  [Researcher] ✅ Successfully added {created_count} new questions.")
            
        except Exception as e:
            print(f"  [Researcher] ❌ Failed to generate content: {e}")

# ============================================================================
# AGENT 5: THE SOCRATIC TUTOR (Level 7 - Conversational)
# ============================================================================
class TutorAgent:
    """
    engages in a Socratic dialogue to help the user solve a specific problem.
    """
    def __init__(self):
        self.model = MODEL

    async def chat(self, question_context: dict, chat_history: list, user_message: str):
        """
        question_context: {content, solution, subject, topic}
        chat_history: [{role: "user"|"assistant", content: "..."}]
        """
        import httpx
        
        system_prompt = f"""You are a Socratic Tutor for JEE {question_context['subject']}.
        The student is stuck on this problem:
        "{question_context['content']}"
        
        The actual solution is:
        "{question_context['solution']}"
        
        YOUR GOAL: Help the student solve it themselves.
        RULES:
        1. DO NOT give the answer directly.
        2. Ask leading questions.
        3. Point out specific concepts they might be missing.
        4. Be encouraging but rigorous.
        5. Keep responses short (under 50 words) and conversational.
        """
        
        messages = [{"role": "system", "content": system_prompt}]
        
        # Amazon Nova / Anthropic fix: Assistant cannot be the first non-system message
        if chat_history and chat_history[0].get("role") == "assistant":
            messages.append({"role": "user", "content": "Can you help me?"})
            
        messages.extend(chat_history)
        messages.append({"role": "user", "content": user_message})

        try:
            async with httpx.AsyncClient(timeout=30.0) as client:
                response = await client.post(
                    f"{GROQ_BASE_URL}/chat/completions",
                    headers={
                        "Authorization": f"Bearer {GROQ_API_KEY}",
                    },
                    json={
                        "model": self.model,
                        "messages": messages,
                        "temperature": 0.7
                    }
                )
                
                if response.status_code == 200:
                    return response.json()['choices'][0]['message']['content']
                
                print(f"❌ Tutor API Error: {response.status_code} - {response.text}")
                return f"I'm having trouble connecting to my brain right now (Status: {response.status_code}). Try again?"
        except Exception as e:
            print(f"Tutor Error: {e}")
            return "Thinking too hard... error occurred."

# ============================================================================
# AGENT 3: THE DIRECTOR (Orchestrator)
# ============================================================================
class StudyDirector:
    """
    Orchestrates the collaboration between Analyst, Curator, and Researcher.
    """
    def __init__(self):
        self.agent_name = "StudyDirector_v2"

    async def run_daily_planning(self):
        print(f"[{datetime.now()}] 🤖 Director waking up: Coordinating Faculty Agents...")
        db = SessionLocal()
        try:
            users = db.query(models.User).all()
            for user in users:
                await self._serve_user(db, user)
            
            db.commit()
            print(f"[{datetime.now()}] 😴 Faculty finished planning.")
        except Exception as e:
            print(f"ERROR in Director Planning: {e}")
            db.rollback()
        finally:
            db.close()

    async def _serve_user(self, db: Session, user: models.User):
        # 1. Check existing plan
        today = date.today()
        todays_tasks = db.query(models.Task).filter(
            models.Task.user_id == user.id,
            models.Task.scheduled_date >= datetime.combine(today, datetime.min.time()),
            models.Task.scheduled_date <= datetime.combine(today, datetime.max.time())
        ).count()
        
        if todays_tasks > 0:
            return

        try:
            # Step A: Analyst Diagnoses
            analyst = AnalystAgent(db, user.id)
            diagnosis = analyst.diagnose()
            print(f"  [Analyst] User {user.id} ({user.full_name}): {diagnosis['status']} - {diagnosis['reason']}")
            
            # Step B: Curator Plans
            curator = CuratorAgent(db, user.id)
            # Determine what we NEED
            task_proposal = curator.curator_logic(diagnosis, 0) # 0 is dummy here, we check available next
            
            if not task_proposal:
                print("  [Curator] No task proposed.")
                return

            # Step C: Check Availability & Research if needed (Level 4)
            if diagnosis["focus_topic"]:
                available = curator.check_content_availability(diagnosis["focus_subject"], diagnosis["focus_topic"])
                needed = task_proposal["target_count"]
                
                if available < needed:
                    # Trigger Researcher
                    researcher = ResearcherAgent(db)
                    await researcher.fill_knowledge_gap(diagnosis["focus_subject"], diagnosis["focus_topic"], needed - available)
            
            # Step D: Finalize Collection
            final_task = curator.finalize_task_plan(task_proposal)
            
            if not final_task:
                 print("  [Curator] Failed to finalize task (no questions). Skipping.")
                 return

            print(f"  [Curator] Ready to assign: {final_task['title']}")
            
            # Step E: Director Approves
            self._finalize_task(db, user.id, final_task)
            
        except Exception as e:
            print(f"  [Error] Failed to serve user {user.id}: {e}")

    def _finalize_task(self, db: Session, user_id: int, plan: dict):
        task = models.Task(
            user_id=user_id,
            title=plan["title"],
            description=plan["description"],
            subject=plan["subject"],
            topic=plan["topic"],
            task_type=plan["task_type"],
            difficulty="Medium",
            priority=plan["priority"],
            estimated_time=30,
            scheduled_date=datetime.now(), 
            due_date=datetime.now() + timedelta(hours=24),
            status="todo",
            voice_script=plan.get("voice_script")
        )
        db.add(task)
