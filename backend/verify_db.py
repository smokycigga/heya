from backend.database import SessionLocal
from backend.models import Question
from sqlalchemy import func

def verify():
    db = SessionLocal()
    try:
        total = db.query(Question).count()
        print(f"Total Questions: {total}")
        
        print("\n--- By Subject ---")
        by_subject = db.query(Question.subject, func.count(Question.id)).group_by(Question.subject).all()
        for subject, count in by_subject:
            print(f"{subject}: {count}")
            
        print("\n--- Sample Question ---")
        q = db.query(Question).first()
        if q:
            print(f"ID: {q.id}")
            print(f"Subject: {q.subject}")
            print(f"Content: {q.content[:100]}...")
            
    finally:
        db.close()

if __name__ == "__main__":
    verify()
