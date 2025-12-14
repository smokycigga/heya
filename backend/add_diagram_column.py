from database import SessionLocal, engine
from sqlalchemy import text

def add_column():
    with engine.connect() as conn:
        try:
            conn.execute(text("ALTER TABLE questions ADD COLUMN diagram_svg TEXT"))
            conn.commit()
            print("Successfully added diagram_svg column")
        except Exception as e:
            print(f"Error (column might exist): {e}")

if __name__ == "__main__":
    add_column()
