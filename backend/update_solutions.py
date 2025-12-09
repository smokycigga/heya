
import os
import sys
import pandas as pd
from huggingface_hub import hf_hub_download
import sqlite3

# Extract path from sqlite:///./test.db
db_path = "test.db"

REPO_ID = "datavorous/entrance-exam-dataset"
FILES_MAP = {
    "search_MAIN.parquet": "JEE Main",
    "search_ADVANCED.parquet": "JEE Advanced",
    "search_NEET.parquet": "NEET",
    "search_BITSAT.parquet": "BITSAT",
    "search_WBJEE.parquet": "WBJEE",
    "search_NDA.parquet": "NDA"
}

def update_solutions():
    print(f"Connecting to database at {db_path}...")
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    
    total_updated = 0
    
    for filename, exam_type in FILES_MAP.items():
        print(f"Processing {filename} ({exam_type})...")
        try:
            file_path = hf_hub_download(repo_id=REPO_ID, filename=filename, repo_type="dataset")
            df = pd.read_parquet(file_path)
            
            # Create a dictionary of content -> solution for fast lookup
            # Using content (exact string match) might be fragile if whitespace changed,
            # but usually parquet roundtrip is safe.
            # Alternately, we could just clear and re-ingest if this fails.
            
            # Let's try matching by content snippet or just strictly.
            # To be efficient, let's select ID and content from DB first.
            
            print("  Loading DB questions...")
            cursor.execute("SELECT id, content FROM questions WHERE exam_type = ?", (exam_type,))
            db_questions = cursor.fetchall() # List of (id, content)
            
            # Build a map from content string to ID
            # Warning: Content might be HTML with slight variations.
            
            db_content_map = {row[1]: row[0] for row in db_questions}
            
            batch = []
            
            for i, row in df.iterrows():
                content = row.get('question')
                solution = row.get('answer')
                
                if pd.isna(content) or pd.isna(solution):
                    continue
                    
                content_str = str(content)
                
                # Check if we have this question in DB
                if content_str in db_content_map:
                    q_id = db_content_map[content_str]
                    batch.append((solution, q_id))
            
            if batch:
                print(f"  Updating {len(batch)} solutions for {exam_type}...")
                cursor.executemany("UPDATE questions SET solution = ? WHERE id = ?", batch)
                conn.commit()
                total_updated += len(batch)
                
        except Exception as e:
            print(f"Error processing {filename}: {e}")
            
    print(f"Grand Total Updated: {total_updated}")
    conn.close()

if __name__ == "__main__":
    update_solutions()
