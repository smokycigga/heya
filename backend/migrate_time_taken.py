from sqlalchemy import create_engine, text
import os
import pathlib

# Match the logic in database.py
# Backend/database.py says: project_root = pathlib.Path(__file__).parent.parent
# Since this script runs in backend/, parent is backend/.., which is project root.
project_root = pathlib.Path(os.getcwd()).parent
DATABASE_URL = f"sqlite:///{project_root}/test.db"

print(f"Migrating database at: {DATABASE_URL}")

def migrate_db():
    engine = create_engine(DATABASE_URL)
    with engine.connect() as conn:
        try:
            # Check if column exists
            result = conn.execute(text("PRAGMA table_info(test_attempts)"))
            columns = [row[1] for row in result.fetchall()]
            
            print(f"Current columns: {columns}")
            
            if 'time_taken' not in columns:
                print("Adding time_taken column to test_attempts...")
                conn.execute(text("ALTER TABLE test_attempts ADD COLUMN time_taken INTEGER DEFAULT 0"))
                conn.commit() # Important: explicit commit often needed for DDL in some contexts or drivers
                print("Migration successful: Added time_taken column.")
            else:
                print("Column time_taken already exists.")
                
        except Exception as e:
            print(f"Migration failed: {e}")

if __name__ == "__main__":
    migrate_db()
