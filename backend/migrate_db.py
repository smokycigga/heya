"""
Database Migration Script
Adds new columns for advanced personalization system
"""

import sqlite3
import pathlib

PROJECT_ROOT = pathlib.Path(__file__).parent.parent
DB_PATH = PROJECT_ROOT / "test.db"

def migrate():
    print("🔄 Running database migration for advanced personalization...")
    
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    
    # ========================================
    # Add new columns to user_mastery
    # ========================================
    new_mastery_columns = [
        ("skill_rating", "FLOAT DEFAULT 1000.0"),
        ("current_streak", "INTEGER DEFAULT 0"),
        ("best_streak", "INTEGER DEFAULT 0"),
        ("current_difficulty", "VARCHAR(20) DEFAULT 'Easy'"),
        ("easy_mastered", "BOOLEAN DEFAULT 0"),
        ("medium_mastered", "BOOLEAN DEFAULT 0"),
        ("hard_mastered", "BOOLEAN DEFAULT 0"),
        ("next_review_at", "DATETIME"),
        ("review_interval_days", "INTEGER DEFAULT 1"),
        ("ease_factor", "FLOAT DEFAULT 2.5"),
    ]
    
    for col_name, col_type in new_mastery_columns:
        try:
            cursor.execute(f"ALTER TABLE user_mastery ADD COLUMN {col_name} {col_type}")
            print(f"   ✅ Added user_mastery.{col_name}")
        except sqlite3.OperationalError as e:
            if "duplicate column" in str(e).lower():
                print(f"   ⏭️ user_mastery.{col_name} already exists")
            else:
                print(f"   ⚠️ Error adding {col_name}: {e}")
    
    # ========================================
    # Add difficulty_rating to questions
    # ========================================
    try:
        cursor.execute("ALTER TABLE questions ADD COLUMN difficulty_rating FLOAT DEFAULT 1000.0")
        print("   ✅ Added questions.difficulty_rating")
    except sqlite3.OperationalError as e:
        if "duplicate column" in str(e).lower():
            print("   ⏭️ questions.difficulty_rating already exists")
        else:
            print(f"   ⚠️ Error: {e}")
    
    # ========================================
    # Create user_question_history table
    # ========================================
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS user_question_history (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            question_id INTEGER NOT NULL,
            times_seen INTEGER DEFAULT 1,
            times_correct INTEGER DEFAULT 0,
            times_incorrect INTEGER DEFAULT 0,
            last_result BOOLEAN,
            first_seen_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            last_seen_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            next_review_at DATETIME,
            FOREIGN KEY (user_id) REFERENCES users(id),
            FOREIGN KEY (question_id) REFERENCES questions(id),
            UNIQUE(user_id, question_id)
        )
    """)
    print("   ✅ Created user_question_history table")
    
    # Create indexes for performance
    try:
        cursor.execute("CREATE INDEX IF NOT EXISTS idx_uqh_user ON user_question_history(user_id)")
        cursor.execute("CREATE INDEX IF NOT EXISTS idx_uqh_question ON user_question_history(question_id)")
        cursor.execute("CREATE INDEX IF NOT EXISTS idx_uqh_next_review ON user_question_history(next_review_at)")
        cursor.execute("CREATE INDEX IF NOT EXISTS idx_mastery_next_review ON user_mastery(next_review_at)")
        cursor.execute("CREATE INDEX IF NOT EXISTS idx_mastery_skill ON user_mastery(skill_rating)")
        print("   ✅ Created indexes")
    except Exception as e:
        print(f"   ⚠️ Index creation: {e}")
    
    # ========================================
    # Initialize difficulty ratings for existing questions
    # ========================================
    print("\n🔄 Initializing question difficulty ratings...")
    
    difficulty_ratings = {
        'Easy': 800,
        'easy': 800,
        'Medium': 1000,
        'medium': 1000,
        'Hard': 1200,
        'hard': 1200,
    }
    
    for difficulty, rating in difficulty_ratings.items():
        cursor.execute(
            "UPDATE questions SET difficulty_rating = ? WHERE difficulty = ? AND (difficulty_rating IS NULL OR difficulty_rating = 1000)",
            (rating, difficulty)
        )
    
    updated = cursor.rowcount
    print(f"   ✅ Updated {cursor.rowcount} questions with difficulty ratings")
    
    conn.commit()
    conn.close()
    
    print("\n🎉 Migration complete!")
    print("   New features enabled:")
    print("   • Elo-based skill rating")
    print("   • Difficulty progression")
    print("   • Spaced repetition")
    print("   • Question history tracking")
    print("   • Streak tracking")

if __name__ == "__main__":
    migrate()
