from backend.database import SessionLocal
from backend.models import Question
from sqlalchemy import func

def verify_tags():
    db = SessionLocal()
    try:
        total = db.query(Question).count()
        print(f"Total Questions: {total}")
        
        print("\n--- By Subject ---")
        by_subject = db.query(Question.subject, func.count(Question.id)).group_by(Question.subject).all()
        for subject, count in by_subject:
            print(f"{subject}: {count}")
            
        print("\n--- Top 10 Topics ---")
        by_topic = db.query(Question.topic, func.count(Question.id)).group_by(Question.topic).order_by(func.count(Question.id).desc()).limit(10).all()
        for topic, count in by_topic:
            print(f"{topic}: {count}")
            
        print("\n--- Sample Question with Tags ---")
        q = db.query(Question).filter(Question.subject != "Unknown").first()
        if q:
            print(f"ID: {q.id}")
            print(f"Subject: {q.subject}")
            print(f"Topic: {q.topic}")
            print(f"Tags: {q.tags}")
            
    finally:
        db.close()

if __name__ == "__main__":
    verify_tags()
