
import sqlite3
import pandas as pd
from huggingface_hub import hf_hub_download

db_path = "test.db"
conn = sqlite3.connect(db_path)
cursor = conn.cursor()

# Get 1 question from DB
cursor.execute("SELECT content FROM questions LIMIT 1")
row = cursor.fetchone()
if row:
    db_content = row[0]
    print(f"DB Content (len={len(db_content)}): {db_content[:50]}...")
else:
    print("DB is empty!")
    exit()

# Get 1 from Parquet
filename = "search_MAIN.parquet"
file_path = hf_hub_download(repo_id="datavorous/entrance-exam-dataset", filename=filename, repo_type="dataset")
df = pd.read_parquet(file_path)
pq_content = df.iloc[0]['question']
print(f"PQ Content (len={len(pq_content)}): {pq_content[:50]}...")

# Check if exact match exists
cursor.execute("SELECT count(*) FROM questions WHERE content = ?", (pq_content,))
print(f"Exact matches for PQ content: {cursor.fetchone()[0]}")

conn.close()
