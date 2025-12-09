from backend.database import SessionLocal
from backend.models import Question
from sqlalchemy import func

def check_topic():
    db = SessionLocal()
    try:
        topic = "Thermodynamics"
        print(f"Checking Topic: {topic}")
        
        results = db.query(Question.subject, func.count(Question.id)).filter(
            Question.topic == topic
        ).group_by(Question.subject).all()
        
        for sub, count in results:
            print(f"Subject '{sub}': {count}")
            
    finally:
        db.close()

if __name__ == "__main__":
    check_topic()
