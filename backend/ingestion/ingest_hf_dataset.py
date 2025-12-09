import os
import sys
import pandas as pd
from huggingface_hub import hf_hub_download
from sqlalchemy.orm import Session
from dotenv import load_dotenv

# Add parent directory to path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import database
import models

load_dotenv()

# Create tables if they don't exist
models.Base.metadata.create_all(bind=database.engine)

REPO_ID = "Kratos-AI/pcmb-ots-dataset"
FILES = [
    "sample_PHY_n.xlsx",
    "sample_CHE_n.xlsx",
    "sample_MAT_n.xlsx",
    "sample_BIO_n.xlsx"
]

def ingest():
    db = database.SessionLocal()
    try:
        total_ingested = 0
        for filename in FILES:
            print(f"Processing {filename}...")
            try:
                file_path = hf_hub_download(repo_id=REPO_ID, filename=filename, repo_type="dataset")
                df = pd.read_excel(file_path)
                
                # Normalize columns just in case
                df.columns = [c.lower().strip() for c in df.columns]
                
                for _, row in df.iterrows():
                    # Map fields
                    content = row.get('question_latex')
                    if pd.isna(content):
                        continue # Skip empty questions
                        
                    subject = row.get('subject')
                    topic = row.get('chapter')
                    difficulty = row.get('difficulty')
                    correct_answer = row.get('answer')
                    q_type = row.get('question_type')
                    
                    # Handle NaNs
                    if pd.isna(subject): subject = "Unknown"
                    if pd.isna(topic): topic = "General"
                    if pd.isna(difficulty): difficulty = "Medium"
                    if pd.isna(correct_answer): correct_answer = ""
                    
                    # Create Question object
                    q = models.Question(
                        content=str(content),
                        options=[], # Options are embedded in latex for now
                        correct_answer=str(correct_answer),
                        subject=str(subject),
                        topic=str(topic),
                        difficulty=str(difficulty),
                        exam_type="JEE/NEET", # Defaulting for now
                        tags=[str(q_type)] if not pd.isna(q_type) else [],
                        image_url=None # Ignoring images for now as they are not easily linkable without mapping
                    )
                    
                    db.add(q)
                    total_ingested += 1
                
                db.commit()
                print(f"Committed {len(df)} questions from {filename}")
                
            except Exception as e:
                print(f"Error processing {filename}: {e}")
                db.rollback()
                
        print(f"\nTotal questions ingested: {total_ingested}")
        
    finally:
        db.close()

if __name__ == "__main__":
    ingest()
