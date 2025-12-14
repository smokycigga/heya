
import sys
import os
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from datetime import datetime

# Add backend to path
sys.path.append(os.path.join(os.getcwd(), 'backend'))

from database import engine, SessionLocal
from models import Task, User

def diagnose_tasks():
    session = SessionLocal()
    try:
        users = session.query(User).all()
        print(f"Found {len(users)} users.")
        
        for user in users:
            print(f"\nUser: {user.email} (ID: {user.id})")
            
            # Check for any tasks
            tasks = session.query(Task).filter(Task.user_id == user.id).all()
            print(f"Total Tasks: {len(tasks)}")
            
            # Check for pending Agent tasks
            pending = [t for t in tasks if t.status == 'todo' and t.task_type == 'Test']
            print(f"Pending 'Test' Tasks: {len(pending)}")
            
            for t in pending:
                print(f"  - [ID: {t.id}] {t.title}")
                print(f"    Scheduled: {t.scheduled_date}")
                print(f"    Voice Script: {'YES' if t.voice_script else 'NO'}")
                print(f"    Desc: {t.description[:50]}...")

    except Exception as e:
        print(f"Error: {e}")
    finally:
        session.close()

if __name__ == "__main__":
    diagnose_tasks()
