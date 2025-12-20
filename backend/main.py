from fastapi import FastAPI, Depends, HTTPException, status, WebSocket, WebSocketDisconnect, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from sqlalchemy.sql.expression import func, desc
from typing import List, Dict
import random
import uuid
from datetime import timedelta
import json
import re
import os

import models, database, schemas, personalization, exam_config, auth
from dotenv import load_dotenv
from rate_limiter import RateLimitMiddleware

load_dotenv()

models.Base.metadata.create_all(bind=database.engine)

app = FastAPI(title="Exam Generator Backend")

# Add Rate Limiting (must be added before CORS)
app.add_middleware(RateLimitMiddleware)

# --- Autonomous Agent (Level 2) ---
from apscheduler.schedulers.asyncio import AsyncIOScheduler
from autonomous_agent import StudyDirector
from datetime import datetime

@app.on_event("startup")
async def start_autonomous_agent():
    scheduler = AsyncIOScheduler()
    agent = StudyDirector()
    
    # Run daily planning every day at 6 AM
    scheduler.add_job(agent.run_daily_planning, 'cron', hour=6, minute=0)
    
    # FOR DEMO: Run it 5 seconds after startup so user sees it working immediately
    scheduler.add_job(agent.run_daily_planning, 'date', run_date=datetime.now() + timedelta(seconds=5))
    
    scheduler.start()
    print("✅ Autonomous Agent (Level 2) initialized & scheduled.")

# CORS Configuration - Allow production domain and localhost for development
allowed_origins_env = os.getenv("ALLOWED_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000")
allowed_origins = [origin.strip() for origin in allowed_origins_env.split(",")]

# Always add production domain if not already present
production_origins = [
    "https://bodhai.study",
    "https://www.bodhai.study",
]
for origin in production_origins:
    if origin not in allowed_origins:
        allowed_origins.append(origin)

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)

# WebSocket Connection Manager
class ConnectionManager:
    def __init__(self):
        # Map user_id to list of active websockets
        self.active_connections: Dict[int, List[WebSocket]] = {}

    async def connect(self, websocket: WebSocket, user_id: int):
        await websocket.accept()
        if user_id not in self.active_connections:
            self.active_connections[user_id] = []
        self.active_connections[user_id].append(websocket)

    def disconnect(self, websocket: WebSocket, user_id: int):
        if user_id in self.active_connections:
            if websocket in self.active_connections[user_id]:
                self.active_connections[user_id].remove(websocket)
            if not self.active_connections[user_id]:
                del self.active_connections[user_id]

    async def send_personal_message(self, message: str, websocket: WebSocket):
        await websocket.send_text(message)

    async def broadcast_to_user(self, message: dict, user_id: int):
        if user_id in self.active_connections:
            for connection in self.active_connections[user_id]:
                await connection.send_json(message)

manager = ConnectionManager()

# Dependency
def get_db():
    db = database.SessionLocal()
    try:
        yield db
    finally:
        db.close()

@app.get("/")
def read_root():
    return {"message": "Welcome to the Exam Generator API"}

@app.websocket("/ws/{user_id}")
async def websocket_endpoint(websocket: WebSocket, user_id: int):
    await manager.connect(websocket, user_id)
    try:
        while True:
            data = await websocket.receive_text()
            # Echo or process incoming messages if needed
            await manager.send_personal_message(f"You wrote: {data}", websocket)
    except WebSocketDisconnect:
        manager.disconnect(websocket, user_id)


# Auth Endpoints
import requests
from fastapi.responses import RedirectResponse
import os

# GOOGLE AUTH CONFIG
GOOGLE_CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID", "YOUR_GOOGLE_CLIENT_ID")
GOOGLE_CLIENT_SECRET = os.getenv("GOOGLE_CLIENT_SECRET", "YOUR_GOOGLE_CLIENT_SECRET")
# Use environment variable or construct from backend URL
# Use environment variable or construct from backend URL
is_dev = os.getenv("DEV_MODE", "false").lower() == "true"
default_backend_url = "http://localhost:8000" if is_dev else "https://backend.bodhai.study"
BACKEND_URL = os.getenv("BACKEND_URL", default_backend_url)
GOOGLE_REDIRECT_URI = os.getenv("GOOGLE_REDIRECT_URI", f"{BACKEND_URL}/auth/google/callback")

@app.get("/auth/google/login")
def login_google():
    return RedirectResponse(
        f"https://accounts.google.com/o/oauth2/auth?response_type=code&client_id={GOOGLE_CLIENT_ID}&redirect_uri={GOOGLE_REDIRECT_URI}&scope=openid%20profile%20email&access_type=offline"
    )

@app.get("/auth/google/callback")
def auth_google_callback(code: str, db: Session = Depends(get_db)):
    token_url = "https://accounts.google.com/o/oauth2/token"
    data = {
        "code": code,
        "client_id": GOOGLE_CLIENT_ID,
        "client_secret": GOOGLE_CLIENT_SECRET,
        "redirect_uri": GOOGLE_REDIRECT_URI,
        "grant_type": "authorization_code",
    }
    response = requests.post(token_url, data=data)
    access_token = response.json().get("access_token")
    
    if not access_token:
        raise HTTPException(status_code=400, detail="Failed to retrieve access token from Google")
    
    # Get user info
    user_info = requests.get("https://www.googleapis.com/oauth2/v1/userinfo", headers={"Authorization": f"Bearer {access_token}"}).json()
    email = user_info.get("email")
    name = user_info.get("name")
    
    # Check/Create user
    user = db.query(models.User).filter(models.User.email == email).first()
    if not user:
        # Create user with random password
        import secrets
        random_password = secrets.token_urlsafe(16)
        hashed_password = auth.get_password_hash(random_password)
        user = models.User(email=email, full_name=name, hashed_password=hashed_password)
        db.add(user)
        db.commit()
        db.refresh(user)
    
    # Create App JWT
    access_token_expires = timedelta(minutes=auth.ACCESS_TOKEN_EXPIRE_MINUTES)
    app_token = auth.create_access_token(
        data={"sub": user.email}, expires_delta=access_token_expires
    )
    
    # Redirect to frontend
    FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:3000")
    return RedirectResponse(f"{FRONTEND_URL}/auth/callback?token={app_token}")

@app.post("/register", response_model=schemas.UserResponse)
def register(user: schemas.UserCreate, db: Session = Depends(get_db)):
    # Check if email already exists
    db_user = db.query(models.User).filter(models.User.email == user.email).first()
    if db_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Get current user count to determine user number
    current_user_count = db.query(models.User).count()
    user_number = current_user_count + 1
    
    # Determine if user gets access or goes to waitlist
    CAPACITY_LIMIT = 1000
    is_active = user_number <= CAPACITY_LIMIT
    waitlist_position = None if is_active else (user_number - CAPACITY_LIMIT)
    
    # Create user
    hashed_password = auth.get_password_hash(user.password)
    db_user = models.User(
        email=user.email,
        hashed_password=hashed_password,
        full_name=user.full_name,
        user_number=user_number,
        is_active=is_active,
        waitlist_position=waitlist_position
    )
    
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    
    print(f"New user registered: #{user_number}, Active: {is_active}, Waitlist: {waitlist_position}")
    
    return db_user

@app.post("/token", response_model=schemas.Token)
def login_for_access_token(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.email == form_data.username).first()
    if not user or not auth.verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    access_token_expires = timedelta(minutes=auth.ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = auth.create_access_token(
        data={"sub": user.email}, expires_delta=access_token_expires
    )
    return {"access_token": access_token, "token_type": "bearer"}

@app.get("/users/me", response_model=schemas.UserResponse)
def read_users_me(current_user: models.User = Depends(auth.get_current_user)):
    return current_user

@app.post("/generate_test", response_model=schemas.TestResponse)
def generate_test(request: schemas.TestRequest, db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_user)):
    # Use authenticated user_id
    user_id = current_user.id
    
    selected_questions = []
    
    # Check if this is a single-subject test or mixed/full exam
    if request.subject and request.subject not in ["Unknown", ""]:
        # Single Subject Adaptive Generation
        selected_questions = personalization.get_adaptive_questions(
            db, user_id, request.subject, request.num_questions
        )
        
        # Fallback: If adaptive returns empty, get random questions
        if not selected_questions:
            print(f"Adaptive selection returned empty for subject {request.subject}, using random fallback")
            selected_questions = db.query(models.Question).filter(
                models.Question.subject == request.subject
            ).order_by(func.random()).limit(request.num_questions).all()
    else:
        # Full Exam Mode / Mixed Test -> Use Exam Config
        config = exam_config.get_exam_config(request.exam_type)
        subjects_config = config["subjects"]
        
        # For mixed tests, distribute questions across subjects
        # If num_questions is specified, use that; otherwise use config
        total_requested = request.num_questions if request.num_questions else sum(subjects_config.values())
        
        # Distribute questions proportionally across subjects
        subject_list = list(subjects_config.keys())
        questions_per_subject = max(1, total_requested // len(subject_list))
        
        for subject in subject_list:
            # Get adaptive questions for each subject
            sub_qs = personalization.get_adaptive_questions(
                db, user_id, subject, questions_per_subject
            )
            
            # Fallback for each subject
            if not sub_qs:
                print(f"Adaptive selection returned empty for subject {subject}, using random fallback")
                sub_qs = db.query(models.Question).filter(
                    models.Question.subject == subject
                ).order_by(func.random()).limit(questions_per_subject).all()
            
            selected_questions.extend(sub_qs)
        
        # Trim to exact count if needed
        selected_questions = selected_questions[:total_requested]
            
    return {
        "test_id": str(uuid.uuid4()),
        "questions": selected_questions
    }

# New Endpoint for Agentic Tasks to load their questions
@app.post("/api/questions/batch")
def get_questions_batch(ids: List[int], db: Session = Depends(get_db)):
    questions = db.query(models.Question).filter(models.Question.id.in_(ids)).all()
    return questions

@app.post("/submit_test", response_model=schemas.TestResult)
async def submit_test(submission: schemas.TestSubmission, db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_user)):
    # Verify submission user matches token user (optional but good practice)
    if submission.user_id != current_user.id:
        # We can either raise error or just override it
        submission.user_id = current_user.id
        
    score = 0
    correct_count = 0
    incorrect_count = 0
    details = []
    
    # Get Marking Scheme
    config = exam_config.get_exam_config(submission.exam_type)
    marking = config["marking_scheme"]
    
    for answer in submission.answers:
        question = db.query(models.Question).filter(models.Question.id == answer.question_id).first()
        if not question:
            continue
        
        # Parse options (stored as JSON array string)
        options = question.options
        if isinstance(options, str):
            try:
                options = json.loads(options)
            except:
                options = []
        
        # Extract correct answer content from "The correct answer is:\n $...$"
        correct_answer_raw = question.correct_answer or ""
        correct_content = correct_answer_raw
        
        match = re.search(r'correct answer is[:\s]*(.+)', correct_answer_raw, re.IGNORECASE | re.DOTALL)
        if match:
            correct_content = match.group(1).strip()
        
        # Normalize for comparison - remove whitespace, backslashes, $, and HTML tags
        def normalize(s):
            if not s:
                return ""
            # Strip HTML tags
            s = re.sub(r'<[^>]+>', '', s)
            return re.sub(r'[\s\\$]+', '', s).lower()
        
        norm_correct = normalize(correct_content)
        
        # Find which option index matches the correct answer
        correct_option_index = -1
        for i, opt in enumerate(options):
            opt_text = opt if isinstance(opt, str) else str(opt)
            norm_opt = normalize(opt_text)
            if norm_opt and norm_correct and (norm_opt == norm_correct or norm_correct in norm_opt or norm_opt in norm_correct):
                correct_option_index = i
                break
        
        # User's answer could be: index (0,1,2,3), letter (A,B,C,D), or the content itself
        user_ans = answer.selected_option
        user_option_index = -1
        
        # Try to parse as index
        if user_ans.isdigit():
            user_option_index = int(user_ans)
        # Try to parse as letter
        elif len(user_ans) == 1 and user_ans.upper() in 'ABCD':
            user_option_index = ord(user_ans.upper()) - ord('A')
        # Otherwise match content
        else:
            norm_user = normalize(user_ans)
            for i, opt in enumerate(options):
                opt_text = opt if isinstance(opt, str) else str(opt)
                if normalize(opt_text) == norm_user:
                    user_option_index = i
                    break
        
        is_correct = (user_option_index == correct_option_index and correct_option_index >= 0)
        
        if is_correct:
            score += marking["correct"]
            correct_count += 1
        else:
            # Check if unattempted? (Frontend should send null or "skipped"?)
            # Assuming if sent, it's attempted.
            score += marking["incorrect"] # usually negative
            incorrect_count += 1
            
        details.append({
            "question_id": question.id,
            "user_answer": answer.selected_option,
            "correct_answer": question.correct_answer,
            "correct_option_index": correct_option_index,
            "user_option_index": user_option_index,
            "is_correct": is_correct
        })
        
    # Save attempt
    attempt = models.TestAttempt(
        user_id=submission.user_id,
        score=score,
        total_questions=len(submission.answers),
        correct_count=correct_count,
        incorrect_count=incorrect_count,
        time_taken=submission.time_taken, # Added: Save time taken
        details=details
    )
    db.add(attempt)
    db.commit()
    
    # Update Mastery (The "Learning" Step)
    personalization.update_mastery(db, submission.user_id, details)
    
    # Notify User via WebSocket
    await manager.broadcast_to_user({
        "type": "TEST_RESULT",
        "score": score,
        "correct": correct_count,
        "total": len(submission.answers)
    }, submission.user_id)
    
    return {
        "score": score,
        "total_questions": len(submission.answers),
        "correct_count": correct_count,
        "incorrect_count": incorrect_count,
        "details": details
    }

# ============================================================================
# USER TEST RESULTS ENDPOINT
# ============================================================================

@app.get("/api/user-test-results/{user_id}")
def get_user_test_results(user_id: str, db: Session = Depends(get_db)):
    """Get all test results for a user"""
    # Handle both string clerk IDs and integer database IDs
    try:
        # Try to parse as integer (database ID)
        db_user_id = int(user_id)
    except ValueError:
        # It's a clerk ID (string like "user_xxx"), find user by clerk_id or return empty
        # For now, return empty results for unmatched users
        return {"results": [], "total": 0}
    
    attempts = db.query(models.TestAttempt).filter(
        models.TestAttempt.user_id == db_user_id
    ).order_by(models.TestAttempt.created_at.desc()).all()
    
    results = []
    for attempt in attempts:
        results.append({
            "id": attempt.id,
            "score": attempt.score,
            "totalQuestions": attempt.total_questions,
            "correctAnswers": attempt.correct_count,
            "incorrectAnswers": attempt.incorrect_count,
            "timeTaken": getattr(attempt, 'time_taken', 0) or 0,
            "createdAt": attempt.created_at.isoformat() if attempt.created_at else None,
            "results": {
                "correct_answers": attempt.correct_count,
                "incorrect_answers": attempt.incorrect_count
            }
        })
    
    return {"results": results, "total": len(results)}

# ============================================================================
# AGENTIC COACHING ENDPOINTS
# ============================================================================

@app.post("/coaching/analyze-test")
async def analyze_test_results(
    request: Request,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    """
    Analyze a SPECIFIC test that was just taken.
    Receives actual test data (questions, answers, mistakes) and returns AI analysis.
    Uses Redis caching to avoid repeated API calls on page refresh.
    """
    from agentic_coach import analyze_specific_test
    from cache import get_cached_coaching_analysis, set_cached_coaching_analysis, get_test_hash
    
    try:
        data = await request.json()
        
        test_results = data.get('test_results', {})
        question_analysis = data.get('question_analysis', [])
        topic_performance = data.get('topic_performance', [])
        subjects = data.get('subjects', [])
        
        # Validate we have data
        if not question_analysis and not topic_performance:
            return {
                "success": False,
                "error": "No test data provided",
                "advice": None
            }
        
        # Generate a unique hash for this test attempt
        test_hash = get_test_hash(test_results, question_analysis)
        
        # Check Redis cache first
        cached_result = get_cached_coaching_analysis(current_user.id, test_hash)
        if cached_result:
            print(f"Cache HIT for coaching analysis: user={current_user.id}, hash={test_hash}")
            cached_result["cached"] = True
            return cached_result
        
        print(f"Cache MISS for coaching analysis: user={current_user.id}, hash={test_hash}")
        
        # Call the AI analyzer - NO fallback
        result = await analyze_specific_test(
            test_results=test_results,
            question_analysis=question_analysis,
            topic_performance=topic_performance,
            subjects=subjects
        )
        
        # Cache successful results
        if result.get("success"):
            set_cached_coaching_analysis(current_user.id, test_hash, result, ttl=3600)  # 1 hour TTL
        
        return result
        
    except Exception as e:
        print(f"Test analysis error: {e}")
        return {
            "success": False,
            "error": str(e),
            "advice": None
        }


@app.get("/coaching/stats")
async def get_user_learning_stats(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    """Get comprehensive learning statistics for the user"""
    stats = personalization.get_user_stats(db, current_user.id)
    return stats

@app.post("/coaching/advice")
async def get_coaching_advice(
    subject: str = "Physics",
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    """Get comprehensive AI-powered multi-subject coaching advice"""
    from agentic_coach import generate_multi_subject_coaching
    
    # Get user stats
    user_stats = personalization.get_user_stats(db, current_user.id)
    
    # Get weak topics for ALL subjects (comprehensive analysis)
    subjects_to_analyze = ["Physics", "Chemistry", "Mathematics"]
    
    all_weak_topics = {}
    subject_performance = {}
    
    for subj in subjects_to_analyze:
        # Get mastery records for this subject
        mastery_records = db.query(models.UserMastery).filter(
            models.UserMastery.user_id == current_user.id,
            models.UserMastery.subject == subj
        ).all()
        
        if mastery_records:
            total_attempted = sum(m.questions_attempted for m in mastery_records)
            total_correct = sum(m.questions_correct for m in mastery_records)
            avg_skill = sum(m.skill_rating for m in mastery_records) / len(mastery_records)
            
            # Get weak topics for this subject
            sorted_records = sorted(mastery_records, key=lambda m: m.skill_rating)
            weak = [m.topic for m in sorted_records[:3]]  # Top 3 weak topics
            strong = [m.topic for m in sorted_records[-2:]] if len(sorted_records) >= 2 else []
            
            all_weak_topics[subj] = weak
            subject_performance[subj] = {
                "attempted": total_attempted,
                "correct": total_correct,
                "accuracy": (total_correct / total_attempted * 100) if total_attempted > 0 else 0,
                "skill_rating": avg_skill,
                "weak_topics": weak,
                "strong_topics": strong
            }
    
    # Get recent test performance
    recent_attempt = db.query(models.TestAttempt).filter(
        models.TestAttempt.user_id == current_user.id
    ).order_by(models.TestAttempt.created_at.desc()).first()
    
    recent_performance = {
        "score": recent_attempt.score if recent_attempt else 0,
        "correct": recent_attempt.correct_count if recent_attempt else 0,
        "total": recent_attempt.total_questions if recent_attempt else 0
    }
    
    # Try AI-powered analysis first, with local fallback
    try:
        advice = await generate_multi_subject_coaching(
            subject_performance=subject_performance,
            recent_performance=recent_performance,
            user_stats=user_stats,
            current_test_subject=subject
        )
    except Exception as e:
        print(f"AI coaching error, using local fallback: {e}")
        # Fallback to local comprehensive advice
        advice = generate_comprehensive_advice(
            subject_performance=subject_performance,
            recent_performance=recent_performance,
            user_stats=user_stats,
            primary_subject=subject
        )
    
    return {
        "advice": advice,
        "stats": user_stats,
        "subject_analysis": subject_performance
    }

@app.post("/api/reports/generate-weekly")
async def generate_weekly_report_api(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    """
    Generate the weekly report card for the user.
    """
    from agentic_coach import generate_weekly_report
    
    # 1. Fetch Weekly Data (Last 7 Days)
    week_ago = datetime.now() - timedelta(days=7)
    recent_attempts = db.query(models.TestAttempt).filter(
        models.TestAttempt.user_id == current_user.id,
        models.TestAttempt.created_at >= week_ago
    ).all()
    
    # Aggregate Stats
    total_qs = sum(a.total_questions for a in recent_attempts)
    total_correct = sum(a.correct_count for a in recent_attempts)
    total_time_sec = sum(getattr(a, 'time_taken', 0) or 0 for a in recent_attempts)
    
    # Active Days
    active_days = set()
    for a in recent_attempts:
        active_days.add(a.created_at.date())
        
    activity_data = {
        "total_questions": total_qs,
        "accuracy": (total_correct / total_qs * 100) if total_qs > 0 else 0,
        "hours_spent": total_time_sec / 3600,
        "active_days_count": len(active_days)
    }
    
    # 2. Fetch User Profile (Strengths/Weaknesses)
    user_stats = personalization.get_user_stats(db, current_user.id)
    
    # 3. Generate Report
    report = await generate_weekly_report(user_stats, activity_data)
    
    return report


def generate_comprehensive_advice(
    subject_performance: dict,
    recent_performance: dict,
    user_stats: dict,
    primary_subject: str
) -> dict:
    """Generate detailed multi-subject coaching advice locally (no API rate limits)"""
    
    # Subject-specific study resources and tips
    SUBJECT_RESOURCES = {
        "Physics": {
            "books": ["HC Verma Concepts of Physics", "DC Pandey", "Irodov", "NCERT Physics"],
            "youtube": ["PhysicsWallah", "Unacademy JEE", "Mohit Tyagi"],
            "topic_tips": {
                "Mechanics": "Master FBD and constraint equations. Solve HC Verma Ch 5-6 completely.",
                "Electrostatics": "Focus on Gauss's Law and potential energy concepts. Do Irodov problems 3.1-3.50.",
                "Thermodynamics": "Understand state vs path functions. Practice PV diagrams from HC Verma Ch 26.",
                "Optics": "Ray diagrams are key. Practice NCERT + HCV Ch 18 for wave optics.",
                "Modern Physics": "Memorize formulas but understand photoelectric effect deeply. HCV Vol 2 Ch 42-47.",
                "Waves": "SHM and superposition concepts. DC Pandey Waves module is excellent.",
                "Magnetism": "Magnetic field due to current-carrying conductors. Focus on Biot-Savart and Ampere's law.",
                "Current Electricity": "Kirchhoff's laws and RC circuits. Solve NCERT examples thoroughly.",
                "Rotational Motion": "Moment of inertia calculations and rolling. HC Verma Ch 10 is essential."
            }
        },
        "Chemistry": {
            "books": ["NCERT Chemistry", "MS Chauhan Organic", "VK Jaiswal Inorganic", "N. Awasthi Physical"],
            "youtube": ["Pankaj Sir Organic", "Unacademy Chemistry", "ATP Star"],
            "topic_tips": {
                "Organic Chemistry": "Reaction mechanisms are key. MS Chauhan is the bible for this.",
                "Inorganic Chemistry": "NCERT is must for theory. VK Jaiswal for practice.",
                "Physical Chemistry": "Mole concept and equilibrium first. Narendra Awasthi for numericals.",
                "Coordination Compounds": "Master IUPAC naming and isomerism. NCERT Chapter 9.",
                "Chemical Bonding": "Hybridization and MOT concepts. NCERT + VK Jaiswal.",
                "Electrochemistry": "Nernst equation applications. Practice from N. Awasthi.",
                "Chemical Kinetics": "Order vs molecularity. Integrated rate equations from NCERT.",
                "Thermodynamics": "Hess's Law and Gibbs energy. N. Awasthi Chapter 5.",
                "Equilibrium": "ICE tables for ionic equilibrium. Very high weightage in JEE."
            }
        },
        "Mathematics": {
            "books": ["Cengage Series", "Arihant", "RD Sharma", "NCERT Exemplar"],
            "youtube": ["Mohit Tyagi", "Mathongo", "Vedantu JEE"],
            "topic_tips": {
                "Calculus": "Integration by parts and substitution first. Sameer Bansal Calculus.",
                "Algebra": "Quadratics and progressions. Cengage Algebra Vol 1.",
                "Coordinate Geometry": "Conic sections are high-weightage. Cengage Coordinate Geometry.",
                "Trigonometry": "Compound angles and identities. SL Loney is classic.",
                "Probability": "Conditional probability and Bayes. NCERT + Cengage.",
                "Vectors": "3D geometry concepts. Cengage Vectors and 3D.",
                "Matrices": "Properties and transformations. Arihant Matrices.",
                "Differential Equations": "Variable separable and linear first. Cengage DE module.",
                "Permutations": "Arrangements and selections. Practice variety of problems."
            }
        }
    }
    
    # Analyze which subjects need most attention
    subjects_by_priority = []
    for subj, perf in subject_performance.items():
        if perf["attempted"] > 0:
            subjects_by_priority.append({
                "subject": subj,
                "accuracy": perf["accuracy"],
                "attempted": perf["attempted"],
                "weak_topics": perf["weak_topics"],
                "strong_topics": perf.get("strong_topics", [])
            })
    
    # Sort by accuracy (lowest first = needs most work)
    subjects_by_priority.sort(key=lambda x: x["accuracy"])
    
    # Build comprehensive advice
    overall_accuracy = recent_performance.get("correct", 0) / max(recent_performance.get("total", 1), 1) * 100
    
    # Greeting based on performance
    if overall_accuracy >= 80:
        greeting = f"Excellent work! {overall_accuracy:.0f}% accuracy shows strong preparation. Let's refine your remaining weak areas."
    elif overall_accuracy >= 60:
        greeting = f"Good effort with {overall_accuracy:.0f}% accuracy! You're on track. Let's strengthen a few key areas."
    elif overall_accuracy >= 40:
        greeting = f"Solid attempt! {overall_accuracy:.0f}% accuracy gives us clear direction. Focus on the topics below."
    else:
        greeting = f"Every test is a learning opportunity. {overall_accuracy:.0f}% accuracy means we have specific areas to work on."
    
    # Performance analysis covering all subjects
    analyzed_subjects = []
    for sp in subjects_by_priority:
        if sp["attempted"] > 0:
            analyzed_subjects.append(f"{sp['subject']} ({sp['accuracy']:.0f}%)")
    
    performance_analysis = f"Your performance: {', '.join(analyzed_subjects) if analyzed_subjects else 'No subjects analyzed yet'}. "
    
    if subjects_by_priority:
        weakest = subjects_by_priority[0]
        if weakest["accuracy"] < 60:
            performance_analysis += f"{weakest['subject']} needs the most attention with {weakest['accuracy']:.0f}% accuracy. "
        
        if len(subjects_by_priority) > 1:
            strongest = subjects_by_priority[-1]
            if strongest["accuracy"] >= 70:
                performance_analysis += f"{strongest['subject']} ({strongest['accuracy']:.0f}%) is your strongest area."
    
    # Multi-subject study plan
    study_plan = []
    day = 1
    for sp in subjects_by_priority[:3]:  # Top 3 subjects needing work
        if sp["weak_topics"]:
            subj = sp["subject"]
            topic = sp["weak_topics"][0] if sp["weak_topics"] else "fundamentals"
            resources = SUBJECT_RESOURCES.get(subj, {})
            books = resources.get("books", ["NCERT"])
            
            # Get topic-specific tip
            topic_tips = resources.get("topic_tips", {})
            specific_tip = ""
            for key, tip in topic_tips.items():
                if key.lower() in topic.lower() or topic.lower() in key.lower():
                    specific_tip = f" ({tip})"
                    break
            
            study_plan.append(f"Day {day}: {subj} - {topic} using {books[0]}{specific_tip}")
            day += 1
    
    # Ensure we have 3 days
    while len(study_plan) < 3:
        study_plan.append(f"Day {len(study_plan) + 1}: Review previous topics and attempt 20 mixed questions")
    
    # Get primary weak topic with detailed advice
    primary_weak_topic = "fundamentals"
    primary_weak_subject = primary_subject
    why_struggling = "This area requires consistent practice and conceptual clarity."
    study_tip = "Start with NCERT, then move to advanced problem books."
    
    for sp in subjects_by_priority:
        if sp["weak_topics"]:
            primary_weak_topic = sp["weak_topics"][0]
            primary_weak_subject = sp["subject"]
            resources = SUBJECT_RESOURCES.get(primary_weak_subject, {})
            books = resources.get("books", ["NCERT"])
            youtube = resources.get("youtube", ["YouTube tutorials"])
            topic_tips = resources.get("topic_tips", {})
            
            # Find specific tip
            for key, tip in topic_tips.items():
                if key.lower() in primary_weak_topic.lower() or primary_weak_topic.lower() in key.lower():
                    study_tip = tip
                    break
            else:
                study_tip = f"Start with {books[0]} for this topic, then practice from {books[1] if len(books) > 1 else 'PYQs'}."
            
            why_struggling = f"Students typically struggle with {primary_weak_topic} due to conceptual gaps or lack of practice with specific problem types."
            break
    
    # Motivation based on performance trend
    if overall_accuracy >= 70:
        motivation = f"You're performing above JEE cutoff levels! With focused revision on weak areas, 95+ percentile is achievable."
    elif overall_accuracy >= 50:
        motivation = f"You're on the right path. Students who improve {primary_weak_topic} typically see 10-15 percentile jumps."
    else:
        motivation = f"Every JEE topper had to master fundamentals first. Consistent daily practice on these topics will show results within 2 weeks."
    
    # Next focus
    if subjects_by_priority and subjects_by_priority[0]["weak_topics"]:
        next_focus = f"Focus on {subjects_by_priority[0]['subject']}: {', '.join(subjects_by_priority[0]['weak_topics'][:2])}. Target 70% accuracy in your next test."
    else:
        next_focus = "Take a full-length mock test to identify specific weak areas for targeted practice."
    
    return {
        "greeting": greeting,
        "performance_analysis": performance_analysis,
        "weak_topic_advice": {
            "topic": f"{primary_weak_topic} ({primary_weak_subject})",
            "why_struggling": why_struggling,
            "study_tip": study_tip
        },
        "study_plan": study_plan[:3],
        "motivation": motivation,
        "next_focus": next_focus,
        "subjects_analyzed": list(subject_performance.keys()),
        "multi_subject": True
    }

@app.get("/coaching/progress/{subject}")
async def get_subject_progress(
    subject: str,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    """Get detailed progress for a specific subject"""
    mastery_records = db.query(models.UserMastery).filter(
        models.UserMastery.user_id == current_user.id,
        models.UserMastery.subject == subject
    ).order_by(models.UserMastery.skill_rating.desc()).all()
    
    if not mastery_records:
        return {"status": "no_data", "message": f"No practice data for {subject} yet"}
    
    return {
        "subject": subject,
        "topics_practiced": len(mastery_records),
        "average_mastery": sum(m.mastery_level for m in mastery_records) / len(mastery_records),
        "average_skill_rating": sum(m.skill_rating for m in mastery_records) / len(mastery_records),
        "strongest_topics": [
            {"topic": m.topic, "mastery": m.mastery_level, "skill": m.skill_rating}
            for m in mastery_records[:3]
        ],
        "weakest_topics": [
            {"topic": m.topic, "mastery": m.mastery_level, "skill": m.skill_rating}
            for m in sorted(mastery_records, key=lambda x: x.skill_rating)[:3]
        ],
        "topics_mastered": {
            "easy": sum(1 for m in mastery_records if m.easy_mastered),
            "medium": sum(1 for m in mastery_records if m.medium_mastered),
            "hard": sum(1 for m in mastery_records if m.hard_mastered)
        }
    }

# ============================================================================
# JEE MAIN ANALYTICS ENDPOINTS (99+ Percentile Targeting)
# ============================================================================

@app.get("/jee/insights")
async def get_jee_main_insights():
    """Get JEE Main exam insights and key statistics"""
    import jee_analytics
    return jee_analytics.get_jee_insights()

@app.post("/jee/predict-percentile")
async def predict_jee_percentile(
    score: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    """Predict JEE Main percentile based on score (out of 300)"""
    import jee_analytics
    
    percentile = jee_analytics.predict_percentile(score)
    rank = jee_analytics.get_rank_from_percentile(percentile)
    
    return {
        "score": score,
        "predicted_percentile": percentile,
        "approximate_rank": rank,
        "analysis": {
            "nit_chances": "High" if percentile >= 99 else "Medium" if percentile >= 95 else "Low",
            "iit_advanced_eligible": percentile >= 90,
            "top_nit_branches": percentile >= 99.5
        }
    }

@app.get("/jee/99-plus-gap")
async def get_99_plus_gap_analysis(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    """Analyze gap between current level and 99+ percentile requirement"""
    import jee_analytics
    
    # Get user's mastery data per subject
    mastery_records = db.query(models.UserMastery).filter(
        models.UserMastery.user_id == current_user.id
    ).all()
    
    # Calculate average mastery per subject
    subject_scores = {}
    for subject in ["Physics", "Chemistry", "Mathematics"]:
        subject_records = [m for m in mastery_records if m.subject == subject]
        if subject_records:
            avg_mastery = sum(m.mastery_level for m in subject_records) / len(subject_records)
            subject_scores[subject] = avg_mastery
        else:
            # Fallback: Calculate from recent test attempts if mastery is missing
            attempts = db.query(models.TestAttempt).filter(
                models.TestAttempt.user_id == current_user.id
            ).order_by(models.TestAttempt.created_at.desc()).limit(5).all()
            
            if attempts:
                # Estimate score based on overall performance if subject-specific details aren't strictly tagged
                # This is a heuristic: (Score / Total Questions) * 100
                total_percent = 0
                count = 0
                for a in attempts:
                    if a.total_questions > 0:
                        total_percent += (a.correct_count / a.total_questions) * 100
                        count += 1
                
                estimated_score = total_percent / count if count > 0 else 0
                subject_scores[subject] = estimated_score
            else:
                subject_scores[subject] = 0  # Default to 0 if absolutely no data
    
    gap_analysis = jee_analytics.calculate_99_plus_gap(subject_scores)
    
    return {
        "gap_analysis": gap_analysis,
        "recommendation": "Focus on weak subjects first" if gap_analysis["gap"] > 30 else 
                         "Fine-tune with mock tests" if gap_analysis["gap"] > 10 else
                         "You're on track! Maintain consistency"
    }

@app.get("/jee/topic-priority/{subject}")
async def get_topic_priority(
    subject: str,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    """Get prioritized topic list based on JEE weightage and user weaknesses"""
    import jee_analytics
    
    # Get user's weak and strong topics
    mastery_records = db.query(models.UserMastery).filter(
        models.UserMastery.user_id == current_user.id,
        models.UserMastery.subject == subject
    ).all()
    
    weak_topics = [m.topic for m in sorted(mastery_records, key=lambda x: x.skill_rating)[:5]]
    strong_topics = [m.topic for m in sorted(mastery_records, key=lambda x: x.skill_rating, reverse=True)[:3]]
    
    priority_list = jee_analytics.get_topic_priority(subject, weak_topics, strong_topics)
    
    return {
        "subject": subject,
        "total_topics": len(priority_list),
        "priority_list": priority_list[:15],  # Top 15
        "high_yield_count": sum(1 for p in priority_list if p["is_high_yield"]),
        "user_weak_topics": weak_topics,
        "user_strong_topics": strong_topics
    }

@app.get("/jee/study-plan")
async def get_jee_study_plan(
    days_until_exam: int = 30,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    """Generate personalized 30-day study plan for 99+ percentile"""
    import jee_analytics
    
    # Get weak topics per subject
    user_weak_topics = {}
    for subject in ["Physics", "Chemistry", "Mathematics"]:
        mastery_records = db.query(models.UserMastery).filter(
            models.UserMastery.user_id == current_user.id,
            models.UserMastery.subject == subject
        ).order_by(models.UserMastery.skill_rating.asc()).limit(5).all()
        
        user_weak_topics[subject] = [m.topic for m in mastery_records]
    
    plan = jee_analytics.get_30_day_plan(user_weak_topics, days_until_exam)
    
    return {
        "days_until_exam": days_until_exam,
        "total_study_hours": sum(p["expected_hours"] for p in plan),
        "phases": {
            "core_topics": len([p for p in plan if p["phase"] == "Master Core Topics"]),
            "practice": len([p for p in plan if p["phase"] == "Practice & Analyze"]),
            "revision": len([p for p in plan if p["phase"] in ["Final Revision", "Exam Prep"]])
        },
        "plan": plan
    }

@app.get("/jee/high-yield-topics")
async def get_high_yield_topics():
    """Get high-yield topics that appear most frequently in JEE Main"""
    import jee_analytics
    
    return {
        "high_yield_topics": jee_analytics.HIGH_YIELD_TOPICS,
        "message": "Master these topics for maximum score impact",
        "strategy": "These topics have highest question frequency in JEE Main 2020-2024"
    }

@app.get("/jee/score-to-percentile")
async def get_score_percentile_table():
    """Get score to percentile conversion table"""
    import jee_analytics
    
    table = []
    for (min_score, max_score), percentile in jee_analytics.SCORE_PERCENTILE_MAP.items():
        rank = jee_analytics.get_rank_from_percentile(percentile)
        table.append({
            "score_range": f"{min_score}-{max_score}",
            "percentile": percentile,
            "approximate_rank": rank
        })
    
    return {
        "conversion_table": table,
        "note": "Based on JEE Main 2020-2024 average trends. Actual percentile may vary."
    }


# ============================================================================
# AI ANALYTICS ENDPOINTS
# ============================================================================

@app.get("/api/ai/user-analytics/{user_id}")
async def get_user_analytics(user_id: str, db: Session = Depends(get_db)):
    """Get detailed AI analytics for user dashboard"""
    try:
        if user_id == "undefined" or user_id == "null":
             # Return empty/default structure if user_id is invalid
             return {"success": False, "error": "Invalid User ID"}

        # Try to parse as integer (database ID)
        try:
            db_user_id = int(user_id)
        except ValueError:
            # Handle potential string IDs (e.g. from Clerk/auth providers)
            # For now, if we can't parse it, we might check if it's a clerk_id field in User model
            # But based on other endpoints, it seems we primarily utilize int IDs.
            # Let's try to look it up if we had a clerk_id field, else fail elegantly.
            # Assuming strictly int IDs for this legacy/local setup.
            return {"success": False, "error": "Invalid User ID format"}
    
        # 1. Get Base Stats using personalization module
        stats = personalization.get_user_stats(db, db_user_id)
        
        # 2. Key Metrics Calculation
        # Calculate subject strengths
        mastery_records = db.query(models.UserMastery).filter(
            models.UserMastery.user_id == db_user_id
        ).all()
        
        subject_strengths = {}
        subjects = ["Physics", "Chemistry", "Mathematics"]
        for subj in subjects:
            subj_records = [m for m in mastery_records if m.subject == subj]
            if subj_records:
                # Weighted average of mastery levels
                avg = sum(m.mastery_level for m in subj_records) / len(subj_records)
                subject_strengths[subj] = round(avg / 100.0, 2) # Normalized 0-1
            else:
                subject_strengths[subj] = 0.0

        # Calculate Trends
        # Get attempts ordered by time
        attempts = db.query(models.TestAttempt).filter(
            models.TestAttempt.user_id == db_user_id
        ).order_by(models.TestAttempt.created_at.desc()).limit(10).all()
        
        recent_accuracy = 0.0
        improvement_trend = "stable"
        accuracy_change = 0.0
        
        if attempts:
            # Recent accuracy (last 5 tests)
            recent_attempts = attempts[:5]
            total_recent = sum(a.total_questions for a in recent_attempts)
            correct_recent = sum(a.correct_count for a in recent_attempts)
            recent_accuracy = (correct_recent / total_recent) if total_recent > 0 else 0.0
            
            # Trend calculation (Compare last 3 vs previous 3)
            if len(attempts) >= 6:
                last_3 = attempts[:3]
                prev_3 = attempts[3:6]
                
                acc1 = sum(a.correct_count for a in last_3) / sum(a.total_questions for a in last_3) if sum(a.total_questions for a in last_3) > 0 else 0
                acc2 = sum(a.correct_count for a in prev_3) / sum(a.total_questions for a in prev_3) if sum(a.total_questions for a in prev_3) > 0 else 0
                
                diff = acc1 - acc2
                accuracy_change = diff
                if diff > 0.05:
                    improvement_trend = "improving"
                elif diff < -0.05:
                    improvement_trend = "declining"
        
        # Generate AI Insights
        insights = []
        if recent_accuracy > 0.8:
            insights.append("Your recent performance is excellent! You're ready for advanced topics.")
        elif recent_accuracy < 0.5:
            insights.append("Consider focusing on fundamental concepts to boost your accuracy.")
            
        if stats.get("best_streak", 0) > 5:
            insights.append(f"Great consistency! You hit a streak of {stats['best_streak']} correct answers.")
            
        if subject_strengths:
            strongest_subj = max(subject_strengths, key=subject_strengths.get)
            weakest_subj = min(subject_strengths, key=subject_strengths.get)
            if subject_strengths[strongest_subj] - subject_strengths[weakest_subj] > 0.3:
                insights.append(f"Big gap between {strongest_subj} and {weakest_subj}. Try to balance your study time.")

        return {
            "success": True,
            "profile": {
                "learning_style": "Visual & Practical", # Placeholder or inferred
                "difficulty_preference": "Adaptive",
                "average_accuracy": round(stats.get("overall_accuracy", 0) / 100.0, 2),
                "total_questions_attempted": stats.get("total_questions_attempted", 0),
                "subject_strengths": subject_strengths,
                "weak_areas": stats.get("weakest_topics", []),
                "strong_areas": stats.get("strongest_topics", [])
            },
            "analytics": {
                "insights": insights,
                "patterns": {
                    "accuracy_trend": {
                        "trend": improvement_trend,
                        "change": round(accuracy_change, 3)
                    },
                    "peak_performance_time": {
                        "peak_hour": 10, # Mocked for now, requires timestamp analysis of attempts
                        "peak_performance": 0.85
                    },
                    "learning_velocity": {
                        "current": 1.2 # Arbitrary velocity metric
                    }
                }
            },
            "performance_summary": {
                "total_sessions": len(attempts) if len(attempts) < 10 else db.query(models.TestAttempt).filter(models.TestAttempt.user_id == db_user_id).count(),
                "recent_accuracy": round(recent_accuracy, 2),
                "improvement_trend": improvement_trend
            }
        }
    except Exception as e:
        print(f"User Analytics Error: {e}")
        return {"success": False, "error": str(e)}

@app.get("/api/ai/personalization-insights")
async def get_personalization_insights(db: Session = Depends(get_db)):
    """Get system-wide personalization status"""
    try:
        total_users = db.query(models.User).count()
        
        return {
            "success": True,
            "system_stats": {
                "personalization_system_status": "active",
                "average_personalization_level": 0.85, # Mock metric of system health
                "total_users": total_users,
                "agentic_generations_30d": 1245 # Mock count
            },
            "ai_agents": {
                "difficulty_adjustment_agent": "active",
                "content_curation_agent": "active",
                "spaced_repetition_agent": "active",
                "study_planner_agent": "active"
            }
        }
    except Exception as e:
        return {"success": False, "error": str(e)}


# --- Task Management API ---

@app.post("/api/tasks", response_model=schemas.TaskResponse)
def create_task(task: schemas.TaskCreate, db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_user)):
    db_task = models.Task(**task.dict(), user_id=current_user.id)
    db.add(db_task)
    db.commit()
    db.refresh(db_task)
    return db_task

@app.get("/api/tasks", response_model=List[schemas.TaskResponse])
def read_tasks(skip: int = 0, limit: int = 100, db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_user)):
    tasks = db.query(models.Task).filter(models.Task.user_id == current_user.id).offset(skip).limit(limit).all()
    return tasks

@app.put("/api/tasks/{task_id}", response_model=schemas.TaskResponse)
def update_task(task_id: int, task_update: schemas.TaskUpdate, db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_user)):
    db_task = db.query(models.Task).filter(models.Task.id == task_id, models.Task.user_id == current_user.id).first()
    if not db_task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    update_data = task_update.dict(exclude_unset=True)
    for key, value in update_data.items():
        setattr(db_task, key, value)
    
    db.commit()
    db.refresh(db_task)
    return db_task

@app.delete("/api/tasks/{task_id}")
def delete_task(task_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_user)):
    db_task = db.query(models.Task).filter(models.Task.id == task_id, models.Task.user_id == current_user.id).first()
    if not db_task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    db.delete(db_task)
    db.commit()
    return {"ok": True}

@app.get("/api/study-stats")
def get_study_stats(db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_user)):
    """
    Get aggregated study statistics: streak, active days, activity history.
    Activity is defined as:
    1. Completing a Task (status='done')
    2. Submitting a Test Attempt
    """
    from datetime import datetime, timedelta, date
    
    # 1. Fetch dates of activity
    # Tasks
    completed_tasks = db.query(models.Task.scheduled_date).filter(
        models.Task.user_id == current_user.id,
        models.Task.status == 'done'
    ).all()
    
    # Test Attempts
    test_attempts = db.query(models.TestAttempt.created_at).filter(
        models.TestAttempt.user_id == current_user.id
    ).all()
    
    # Merge dates (convert to date objects)
    activity_dates = set()
    for t in completed_tasks:
        if t.scheduled_date:
            activity_dates.add(t.scheduled_date.date())
            
    for t in test_attempts:
        if t.created_at:
            activity_dates.add(t.created_at.date())
            
    sorted_dates = sorted(list(activity_dates), reverse=True)
    
    # 2. Calculate Streak
    current_streak = 0
    today = date.today()
    
    if sorted_dates:
        # Check if today or yesterday is present to start counting
        if today in activity_dates:
            current_streak = 1
            check_date = today - timedelta(days=1)
        elif (today - timedelta(days=1)) in activity_dates:
            current_streak = 1 # Streak is kept alive if yesterday was active
            check_date = today - timedelta(days=2) # Start checking from day before yesterday
        else:
            current_streak = 0
            check_date = today # Loop won't effectively run or just 0
            
        while check_date in activity_dates and current_streak > 0:
            current_streak += 1
            check_date -= timedelta(days=1)
            
    # 3. Active Days
    active_days_count = len(activity_dates)
    
    # 4. Activity Today details
    today_start = datetime.combine(today, datetime.min.time())
    today_end = datetime.combine(today, datetime.max.time())
    
    questions_today = db.query(func.sum(models.TestAttempt.total_questions)).filter(
        models.TestAttempt.user_id == current_user.id,
        models.TestAttempt.created_at >= today_start,
        models.TestAttempt.created_at <= today_end
    ).scalar() or 0
    
    flashcards_today = 0 # Placeholder until flashcards are implemented
    
    # 5. Last Week Activity History (for chart)
    # Format: [{"day": "Mon", "val": 10}, ...]
    history = []
    for i in range(6, -1, -1):
        d = today - timedelta(days=i)
        day_label = d.strftime("%b %d")
        
        # Count questions on this day
        d_start = datetime.combine(d, datetime.min.time())
        d_end = datetime.combine(d, datetime.max.time())
        
        q_count = db.query(func.sum(models.TestAttempt.total_questions)).filter(
            models.TestAttempt.user_id == current_user.id,
            models.TestAttempt.created_at >= d_start,
            models.TestAttempt.created_at <= d_end
        ).scalar() or 0
        
        history.append({"day": day_label, "val": q_count})
        
    return {
        "streak": current_streak,
        "active_days": active_days_count,
        "activity_today": {
            "questions": questions_today,
            "flashcards": flashcards_today,
            "goal_questions": 50 # Example goal
        },
        "history": history,
        "active_dates": [d.isoformat() for d in sorted_dates] # For calendar
    }


@app.get("/api/leaderboard")
def get_leaderboard(
    db: Session = Depends(database.get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    """
    Returns the top 10 users based on total test scores.
    """
    # 1. Top 10 users
    leaderboard_data = db.query(
        models.User.id,
        models.User.full_name,
        models.User.email,
        func.sum(models.TestAttempt.score).label("total_score"),
        func.sum(models.TestAttempt.total_questions).label("questions_attempted")
    ).join(models.TestAttempt, models.User.id == models.TestAttempt.user_id)\
    .group_by(models.User.id)\
    .order_by(desc("total_score"))\
    .limit(10).all()
    
    result = []
    current_user_in_top_10 = False
    
    avatars = ['🐸', '🧙‍♂️', '🚀', '🐱', '🐶', '🦊', '🦁', '🐯', '🐨', '🐼']
    
    for idx, row in enumerate(leaderboard_data):
        rank = idx + 1
        name = row.full_name if row.full_name else row.email.split('@')[0]
        # Mask name for privacy if not formatted
        if '@' not in name:
             handle = f"@{name.replace(' ', '_').lower()}"
        else:
             handle = f"@{name}"
             
        score = int(row.total_score) if row.total_score else 0
        
        questions = row.questions_attempted if row.questions_attempted else 0
        minutes = questions * 2 # Proxy
        hours = minutes // 60
        mins = minutes % 60
        time_str = f"{hours}h {mins}m"
        
        avatar = avatars[row.id % len(avatars)]
        
        is_me = (row.id == current_user.id)
        if is_me:
            current_user_in_top_10 = True
            
        result.append({
            "id": row.id,
            "name": "You" if is_me else handle,
            "score": score,
            "time": time_str,
            "rank": rank,
            "avatar": avatar
        })

    # If current user not in top 10, find their rank and add them
    if not current_user_in_top_10:
        user_stats = db.query(
            func.sum(models.TestAttempt.score).label("total_score"),
            func.sum(models.TestAttempt.total_questions).label("questions_attempted")
        ).filter(models.TestAttempt.user_id == current_user.id).first()
        
        my_score = int(user_stats.total_score) if (user_stats and user_stats.total_score) else 0
        my_questions = user_stats.questions_attempted if (user_stats and user_stats.questions_attempted) else 0
        
        # Calculate Rank
        subquery = db.query(
            models.TestAttempt.user_id,
            func.sum(models.TestAttempt.score).label("total_score")
        ).group_by(models.TestAttempt.user_id).subquery()
        
        better_users_count = db.query(subquery).filter(subquery.c.total_score > my_score).count()
        my_rank = better_users_count + 1
        
        minutes = my_questions * 2
        hours = minutes // 60
        mins = minutes % 60
        time_str = f"{hours}h {mins}m"
        
        avatar = avatars[current_user.id % len(avatars)]
        
        result.append({
            "id": current_user.id,
            "name": "You",
            "score": my_score,
            "time": time_str,
            "rank": my_rank,
            "avatar": avatar
        })
        
    return result


if __name__ == "__main__":
    import uvicorn
    import pathlib
    import sys
    import re
    
    # Get database path from database configuration
    backend_dir = pathlib.Path(__file__).parent
    db_path = str(backend_dir / "bodh.db")
    
    # Extract SQLite path from DATABASE_URL if it's SQLite
    db_url = os.getenv("DATABASE_URL", "")
    if "sqlite" in db_url:
        # Extract path from sqlite:///path/to/db.db
        match = re.search(r'sqlite:///(.+)', db_url)
        if match:
            db_path = match.group(1)
    
    # Step 1: Ingest the database
    print("\n" + "="*60)
    print("STEP 1: Ingesting dataset into database...")
    print("="*60)
    try:
        from ingestion.ingest_new_dataset import ingest
        ingest()
        print("✅ Dataset ingestion completed successfully!")
    except Exception as e:
        print(f"❌ Error during ingestion: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)
    
    # Step 2: Remove watermarks (only for SQLite databases)
    if "sqlite" in database.SQLALCHEMY_DATABASE_URL.lower():
        print("\n" + "="*60)
        print("STEP 2: Removing watermarks from images...")
        print("="*60)
        try:
            from scripts.remove_watermark import process_database, process_embedded_urls
            # Process base64 images
            print("Processing base64 images...")
            process_database(db_path, dry_run=False)
            # Process external URL images
            print("Processing external URL images...")
            process_embedded_urls(db_path, dry_run=False)
            print("✅ Watermark removal completed successfully!")
        except Exception as e:
            print(f"⚠️  Warning during watermark removal: {e}")
            print("Continuing with server startup...")
            import traceback
            traceback.print_exc()
    else:
        print("\n" + "="*60)
        print("STEP 2: Skipping watermark removal (not SQLite database)")
        print("="*60)
    
    print("\n" + "="*60)
    print("Starting FastAPI server...")
    print("="*60 + "\n")
    
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)


# Level 7: Socratic Tutor Endpoint
from pydantic import BaseModel

class ChatRequest(BaseModel):
    user_id: int
    question_context: dict
    chat_history: list
    user_message: str

@app.post("/api/tutor/chat")
async def chat_with_tutor(request: ChatRequest):
    from autonomous_agent import TutorAgent
    agent = TutorAgent()
    response = await agent.chat(request.question_context, request.chat_history, request.user_message)
    return {"response": response}
