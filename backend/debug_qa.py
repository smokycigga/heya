import sqlite3
import json

conn = sqlite3.connect('test.db')
c = conn.cursor()
c.execute("SELECT options, correct_answer FROM questions LIMIT 1")
r = c.fetchone()
if r:
    print("OPTIONS:", r[0][:1000])
    print("---")
    print("CORRECT:", r[1])
else:
    print("No data")
conn.close()
