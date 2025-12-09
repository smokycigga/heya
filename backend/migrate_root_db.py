import sqlite3
import os
import pathlib

# Get path to root test.db
project_root = pathlib.Path(__file__).parent.parent
db_path = project_root / "test.db"

print(f"Migrating: {db_path}")

conn = sqlite3.connect(str(db_path))
cursor = conn.cursor()

# Check if column exists
cursor.execute("PRAGMA table_info(questions)")
columns = [info[1] for info in cursor.fetchall()]

if "solution" not in columns:
    print("Adding 'solution' column...")
    cursor.execute("ALTER TABLE questions ADD COLUMN solution TEXT")
    conn.commit()
    print("Done!")
else:
    print("'solution' column already exists.")

conn.close()
