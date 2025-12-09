import sqlite3

# Target the root test.db directly
DB_PATH = r"c:\Users\ADMIN\Downloads\e-2-pi-3-main\test.db"


def clear_questions():
    print(f"Connecting to: {DB_PATH}")
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()

    # Get current count
    cursor.execute("SELECT COUNT(*) FROM questions")
    count = cursor.fetchone()[0]
    print(f"Current question count: {count}")

    # Delete all questions
    print("Deleting all questions...")
    cursor.execute("DELETE FROM questions")
    conn.commit()

    # Verify
    cursor.execute("SELECT COUNT(*) FROM questions")
    new_count = cursor.fetchone()[0]
    print(f"Questions after deletion: {new_count}")

    # VACUUM to reclaim space
    print("Vacuuming database...")
    conn.execute("VACUUM")
    conn.close()
    print("Database cleaned successfully!")


if __name__ == "__main__":
    clear_questions()
