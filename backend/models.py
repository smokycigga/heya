from sqlalchemy import Boolean, Column, ForeignKey, Integer, String, JSON, DateTime, Float, Text, UniqueConstraint
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True)
    hashed_password = Column(String)
    full_name = Column(String, nullable=True)
    preferences = Column(JSON, default={}) # e.g. {"target_exam": "JEE Main"}
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    # Waitlist management
    user_number = Column(Integer, unique=True, index=True)  # Registration order (1, 2, 3...)
    is_active = Column(Boolean, default=True)  # True if user can access platform
    waitlist_position = Column(Integer, nullable=True)  # Position in waitlist if not active

    attempts = relationship("TestAttempt", back_populates="user")
    mastery = relationship("UserMastery", back_populates="user")
    question_history = relationship("UserQuestionHistory", back_populates="user")
    tasks = relationship("Task", back_populates="user")

class Question(Base):
    __tablename__ = "questions"

    id = Column(Integer, primary_key=True, index=True)
    content = Column(Text, nullable=False)
    options = Column(JSON, nullable=False)
    correct_answer = Column(String, nullable=False)
    
    # Metadata for filtering
    subject = Column(String, index=True)
    topic = Column(String, index=True)
    sub_topic = Column(String, index=True, nullable=True)
    difficulty = Column(String, index=True)  # Easy, Medium, Hard
    exam_type = Column(String, index=True)
    solution = Column(Text, nullable=True)
    
    # Question difficulty rating (Elo-like, 1000 = average)
    difficulty_rating = Column(Float, default=1000.0)
    
    image_url = Column(String, nullable=True)
    tags = Column(JSON, default=[])
    
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class TestAttempt(Base):
    __tablename__ = "test_attempts"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    score = Column(Float, default=0.0)
    total_questions = Column(Integer, default=0)
    correct_count = Column(Integer, default=0)
    incorrect_count = Column(Integer, default=0)
    time_taken = Column(Integer, default=0) # Added: Time taken in seconds
    details = Column(JSON, default=[])
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User", back_populates="attempts")

class UserMastery(Base):
    """Enhanced mastery tracking with Elo-like skill rating"""
    __tablename__ = "user_mastery"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    subject = Column(String, index=True)
    topic = Column(String, index=True)
    
    # Mastery metrics
    mastery_level = Column(Float, default=50.0)  # 0-100 percentage
    skill_rating = Column(Float, default=1000.0)  # Elo-like rating (800-1600 typical)
    
    # Performance tracking
    questions_attempted = Column(Integer, default=0)
    questions_correct = Column(Integer, default=0)
    current_streak = Column(Integer, default=0)  # Consecutive correct answers
    best_streak = Column(Integer, default=0)
    
    # Difficulty progression
    current_difficulty = Column(String, default="Easy")  # Easy, Medium, Hard
    easy_mastered = Column(Boolean, default=False)
    medium_mastered = Column(Boolean, default=False)
    hard_mastered = Column(Boolean, default=False)
    
    # Spaced repetition
    last_practiced_at = Column(DateTime(timezone=True), server_default=func.now())
    next_review_at = Column(DateTime(timezone=True), nullable=True)  # For spaced repetition
    review_interval_days = Column(Integer, default=1)  # Days until next review
    ease_factor = Column(Float, default=2.5)  # SM-2 algorithm ease factor

    user = relationship("User", back_populates="mastery")

class UserQuestionHistory(Base):
    """Tracks which questions a user has seen/attempted"""
    __tablename__ = "user_question_history"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), index=True)
    question_id = Column(Integer, ForeignKey("questions.id"), index=True)
    
    # Attempt details
    times_seen = Column(Integer, default=1)
    times_correct = Column(Integer, default=0)
    times_incorrect = Column(Integer, default=0)
    last_result = Column(Boolean, nullable=True)  # True=correct, False=incorrect, None=skipped
    
    # Timestamps
    first_seen_at = Column(DateTime(timezone=True), server_default=func.now())
    last_seen_at = Column(DateTime(timezone=True), server_default=func.now())
    
    # Spaced repetition for individual questions
    next_review_at = Column(DateTime(timezone=True), nullable=True)
    
    user = relationship("User", back_populates="question_history")
    
    __table_args__ = (
        UniqueConstraint('user_id', 'question_id', name='unique_user_question'),
    )


class Task(Base):
    __tablename__ = 'tasks'

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey('users.id'), index=True)
    
    title = Column(String, nullable=False)
    description = Column(Text, nullable=True)
    
    # Metadata
    subject = Column(String, index=True) # Physics, Chemistry, Math
    chapter = Column(String, index=True, nullable=True)
    topic = Column(String, index=True, nullable=True)
    task_type = Column(String, default='Study') # Concept, Practice, Test, Revision, Analysis
    difficulty = Column(String, default='Medium') # Easy, Medium, Hard
    energy_requirement = Column(String, default='Medium') # Low, Medium, High
    priority = Column(String, default='Medium') # Low, Medium, High
    
    # Timing
    estimated_time = Column(Integer, default=30) # Minutes
    actual_time_spent = Column(Integer, default=0) # Minutes
    scheduled_date = Column(DateTime(timezone=True), index=True)
    due_date = Column(DateTime(timezone=True), nullable=True)
    completed_at = Column(DateTime(timezone=True), nullable=True)
    
    voice_script = Column(Text, nullable=True) # Level 6: Audio Briefing
    
    status = Column(String, default='todo') # todo, in_progress, done, backlog
    
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    user = relationship('User', back_populates='tasks')

