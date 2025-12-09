# Create a test user
import sqlite3
import hashlib

conn = sqlite3.connect(r'c:\Users\ADMIN\Downloads\e-2-pi-3-main\test.db')
cursor = conn.cursor()

# Check if users table exists
cursor.execute("SELECT name FROM sqlite_master WHERE type='table' AND name='users'")
if not cursor.fetchone():
    print("Creating users table...")
    cursor.execute('''
        CREATE TABLE users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            email TEXT UNIQUE NOT NULL,
            hashed_password TEXT NOT NULL,
            full_name TEXT,
            preferences TEXT DEFAULT '{}',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    conn.commit()
    print("Users table created")
else:
    print("Users table exists")

# Check existing users
cursor.execute("SELECT id, email, full_name FROM users")
users = cursor.fetchall()
print(f"Existing users: {users}")

# Create test user if none exists
if not users:
    # Using bcrypt algorithm similar to passlib
    # For simplicity, we'll create with a known hash
    # Password: test123
    from passlib.context import CryptContext
    pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
    hashed = pwd_context.hash("test123")
    
    cursor.execute(
        "INSERT INTO users (email, hashed_password, full_name) VALUES (?, ?, ?)",
        ("test@example.com", hashed, "Test User")
    )
    conn.commit()
    print("Created test user: test@example.com / test123")

conn.close()
