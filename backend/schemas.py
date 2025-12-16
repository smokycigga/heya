from datetime import datetime
from pydantic import BaseModel
from typing import List, Optional, Dict, Any

class QuestionBase(BaseModel):
    content: str
    options: List[str]
    subject: str
    topic: str
    difficulty: str
    exam_type: str
    tags: List[str]
    image_url: Optional[str] = None
    solution: Optional[str] = None
    correct_answer: Optional[str] = None  # Added for solution view

class QuestionResponse(QuestionBase):
    id: int

    class Config:
        from_attributes = True

class TestRequest(BaseModel):
    subject: Optional[str] = None
    topic: Optional[str] = None
    exam_type: str = "JEE Main"
    num_questions: int = 10
    difficulty: Optional[str] = None

class TestResponse(BaseModel):
    test_id: str # UUID or just a session ID
    questions: List[QuestionResponse]

class AnswerSubmission(BaseModel):
    question_id: int
    selected_option: str # "A", "B", "C", "D" or the actual text

class TestSubmission(BaseModel):
    user_id: int
    exam_type: str = "JEE Main" # Default
    answers: List[AnswerSubmission]
    time_taken: Optional[int] = 0 # Added: Time taken in seconds

class TestResult(BaseModel):
    score: float
    total_questions: int
    correct_count: int
    incorrect_count: int
    details: List[Dict[str, Any]] # Detailed breakdown

class UserBase(BaseModel):
    email: str
    full_name: Optional[str] = None

class UserCreate(UserBase):
    password: str

class UserResponse(UserBase):
    id: int
    is_active: bool = True
    user_number: Optional[int] = None
    waitlist_position: Optional[int] = None

    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    email: Optional[str] = None

class GoogleLoginRequest(BaseModel):
    token: str

class TaskBase(BaseModel):
    title: str
    description: Optional[str] = None
    subject: str
    chapter: Optional[str] = None
    topic: Optional[str] = None
    task_type: str = 'Study'
    difficulty: str = 'Medium'
    energy_requirement: str = 'Medium'
    priority: str = 'Medium'
    estimated_time: int = 30
    scheduled_date: datetime
    status: str = 'todo'

class TaskCreate(TaskBase):
    pass

class TaskUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    subject: Optional[str] = None
    task_type: Optional[str] = None
    difficulty: Optional[str] = None
    energy_requirement: Optional[str] = None
    priority: Optional[str] = None
    estimated_time: Optional[int] = None
    actual_time_spent: Optional[int] = None
    scheduled_date: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    status: Optional[str] = None

class TaskResponse(TaskBase):
    id: int
    user_id: int
    created_at: datetime
    actual_time_spent: int = 0
    completed_at: Optional[datetime] = None

    class Config:
        from_attributes = True

