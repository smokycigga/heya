from database import SessionLocal, engine
from sqlalchemy import text

def add_voice_column():
    with engine.connect() as conn:
        try:
            conn.execute(text("ALTER TABLE tasks ADD COLUMN voice_script TEXT"))
            conn.commit()
            print("Successfully added voice_script column")
        except Exception as e:
            print(f"Error (column might exist): {e}")

if __name__ == "__main__":
    add_voice_column()
