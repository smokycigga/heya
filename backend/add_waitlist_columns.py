"""
Migration script to add waitlist columns to existing users table
Run this once to update the database schema
"""
from sqlalchemy import create_engine, text
from database import SQLALCHEMY_DATABASE_URL

engine = create_engine(SQLALCHEMY_DATABASE_URL)

def migrate():
    with engine.connect() as conn:
        # Add new columns
        try:
            conn.execute(text("ALTER TABLE users ADD COLUMN user_number INTEGER"))
            print("✓ Added user_number column")
        except Exception as e:
            print(f"user_number column might already exist: {e}")
        
        try:
            conn.execute(text("ALTER TABLE users ADD COLUMN is_active BOOLEAN DEFAULT TRUE"))
            print("✓ Added is_active column")
        except Exception as e:
            print(f"is_active column might already exist: {e}")
        
        try:
            conn.execute(text("ALTER TABLE users ADD COLUMN waitlist_position INTEGER"))
            print("✓ Added waitlist_position column")
        except Exception as e:
            print(f"waitlist_position column might already exist: {e}")
        
        conn.commit()
        
        # Update existing users with sequential user_numbers
        try:
            # First, get all users ordered by created_at
            users = conn.execute(text("""
                SELECT id FROM users 
                WHERE user_number IS NULL 
                ORDER BY created_at
            """)).fetchall()
            
            # Update each user with their sequential number
            for idx, user in enumerate(users, start=1):
                user_id = user[0]
                is_active = idx <= 1000
                waitlist_pos = None if idx <= 1000 else idx - 1000
                
                conn.execute(text("""
                    UPDATE users 
                    SET user_number = :user_num,
                        is_active = :is_active,
                        waitlist_position = :waitlist_pos
                    WHERE id = :user_id
                """), {
                    "user_num": idx,
                    "is_active": is_active,
                    "waitlist_pos": waitlist_pos,
                    "user_id": user_id
                })
            
            conn.commit()
            print(f"✓ Updated {len(users)} existing users with user numbers and waitlist status")
        except Exception as e:
            print(f"Error updating existing users: {e}")
        
        # Create unique index on user_number
        try:
            conn.execute(text("CREATE UNIQUE INDEX IF NOT EXISTS ix_users_user_number ON users(user_number)"))
            conn.commit()
            print("✓ Created unique index on user_number")
        except Exception as e:
            print(f"Error creating index: {e}")

if __name__ == "__main__":
    print("Starting waitlist migration...")
    migrate()
    print("Migration complete!")
