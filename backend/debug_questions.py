import sqlite3

conn = sqlite3.connect('test.db')
cursor = conn.cursor()

# Get a question with HTML tags
cursor.execute("SELECT id, content FROM questions WHERE content LIKE '%<div%' LIMIT 3")
rows = cursor.fetchall()

print("=== Questions with <div> tags ===")
for row in rows:
    print(f"\nID: {row[0]}")
    print(f"Content (first 500 chars):\n{row[1][:500]}\n")
    print("-" * 80)

# Get a question with backslash parentheses
cursor.execute("SELECT id, content FROM questions WHERE content LIKE '%\\(%' LIMIT 3")
rows = cursor.fetchall()

print("\n=== Questions with \\( delimiters ===")
for row in rows:
    print(f"\nID: {row[0]}")
    print(f"Content (first 500 chars):\n{row[1][:500]}\n")
    print("-" * 80)

conn.close()
