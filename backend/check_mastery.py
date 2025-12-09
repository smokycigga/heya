from backend.database import SessionLocal
from backend.models import UserMastery

def check_mastery():
    db = SessionLocal()
    try:
        print("Checking UserMastery for User 1...")
        mastery = db.query(UserMastery).filter(UserMastery.user_id == 1).all()
        
        for m in mastery:
            print(f"Topic: {m.topic}, Level: {m.mastery_level}, Attempts: {m.questions_attempted}")
            
    finally:
        db.close()

if __name__ == "__main__":
    check_mastery()
