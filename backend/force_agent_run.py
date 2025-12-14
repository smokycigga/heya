
import sys
import os
import asyncio
from datetime import datetime

# Add backend to path
sys.path.append(os.path.join(os.getcwd(), 'backend'))

from database import SessionLocal
from models import Task, User
from autonomous_agent import StudyDirector

async def force_run():
    session = SessionLocal()
    director = StudyDirector()
    
    # Get the user (assuming ID 1 or the first user found)
    users = session.query(User).all()
    if not users:
        print("No users found!")
        return

    target_user = users[0]
    print(f"🎯 Target User: {target_user.email} (ID: {target_user.id})")

    # 1. DELETE existing tasks for today to force regeneration
    today_str = datetime.now().strftime("%Y-%m-%d")
    existing = session.query(Task).filter(
        Task.user_id == target_user.id,
        Task.task_type == 'Test',
        Task.status == 'todo'
    ).all()
    
    count_deleted = 0
    for t in existing:
        # Check if it looks like a daily task
        if t.scheduled_date and str(t.scheduled_date).startswith(today_str):
            session.delete(t)
            count_deleted += 1
            
    session.commit()
    print(f"🗑️ Deleted {count_deleted} existing daily tasks to force refresh.")

    # 2. RUN the Director
    print("🚀 Launching StudyDirector...")
    await director.run_daily_planning()
    print("✅ StudyDirector finished.")

    # 3. VERIFY
    new_tasks = session.query(Task).filter(
        Task.user_id == target_user.id,
        Task.task_type == 'Test',
        Task.status == 'todo'
    ).order_by(Task.id.desc()).all()
    
    if new_tasks:
        t = new_tasks[0]
        print(f"\n✨ NEW TASK CREATED: {t.title}")
        print(f"   VOICE SCRIPT: {t.voice_script[:100]}..." if t.voice_script else "   ❌ NO VOICE SCRIPT")
    else:
        print("\n❌ Failed to create new task.")

    session.close()

if __name__ == "__main__":
    asyncio.run(force_run())
