import os
import sys
import pandas as pd
import numpy as np
from huggingface_hub import hf_hub_download
from bs4 import BeautifulSoup
from dotenv import load_dotenv

# Add parent directory to path to import backend modules
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import database
import models
from database import SessionLocal, engine
from models import Base, Question

load_dotenv()

# Create tables if they don't exist
Base.metadata.create_all(bind=engine)

REPO_ID = "datavorous/entrance-exam-dataset"
FILES_MAP = {
    "search_MAIN.parquet": "JEE Main",
    "search_ADVANCED.parquet": "JEE Advanced",
    "search_NEET.parquet": "NEET",
    "search_BITSAT.parquet": "BITSAT",
    "search_WBJEE.parquet": "WBJEE",
    "search_NDA.parquet": "NDA"
}

def clean_html(html_content):
    if not html_content:
        return ""
    soup = BeautifulSoup(html_content, "lxml")
    return soup.get_text(separator=" ").strip()

def parse_options(html_options):
    """
    Parses <ul><li>...</li></ul> into a list of strings, preserving LaTeX/math content.
    """
    if not html_options:
        return []
    soup = BeautifulSoup(html_options, "lxml")
    options = []
    for li in soup.find_all("li"):
        # Get the option-data span which contains the LaTeX/math content
        option_data = li.find("span", class_="option-data")
        if option_data:
            # Preserve the inner HTML with LaTeX
            content = ''.join(str(child) for child in option_data.children)
            options.append(content.strip())
        else:
            # Fallback to getting inner HTML of the li
            content = ''.join(str(child) for child in li.children)
            options.append(content.strip())
    return options

def parse_correct_answer(html_correct):
    """
    Extracts the correct answer text or label.
    Sample: <div class="correct-answer">The correct answer is: <span class="option-value">...</span></div>
    """
    if not html_correct:
        return ""
    soup = BeautifulSoup(html_correct, "lxml")
    return soup.get_text(separator=" ").strip()

def ingest():
    db = SessionLocal()
    try:
        total_ingested = 0
        
        for filename, exam_type in FILES_MAP.items():
            print(f"Processing {filename} ({exam_type})...")
            try:
                file_path = hf_hub_download(repo_id=REPO_ID, filename=filename, repo_type="dataset")
                df = pd.read_parquet(file_path)
                
                # Limit for demo purposes if needed, but user asked for ALL.
                # processing 40k might take a bit, let's do it.
                # But for the sake of this interaction, I'll print progress.
                
                batch_size = 1000
                batch = []
                
                for i, row in df.iterrows():
                    content = row.get('question')
                    if pd.isna(content): continue
                    
                    options_html = row.get('options')
                    correct_html = row.get('correct_option')
                    
                    # Parse
                    # We store the RAW HTML in content because it has LaTeX/Images
                    # But we parse options to a list for the DB schema
                    options_list = parse_options(options_html)
                    correct_text = parse_correct_answer(correct_html)
                    
                    # Parse Tags
                    # Format: ['Mathematics', 'Definite Integration', 'JEE Main']
                    tags_list = row.get('tags')
                    if isinstance(tags_list, str):
                        # Sometimes it's a string representation of a list
                        try:
                            import ast
                            tags_list = ast.literal_eval(tags_list)
                        except:
                            tags_list = []
                    elif not isinstance(tags_list, list) and not isinstance(tags_list, np.ndarray):
                         tags_list = []
                         
                    # Extract Metadata
                    subject = "Unknown"
                    topic = "General"
                    
                    if len(tags_list) > 0:
                        subject = tags_list[0] # e.g. Mathematics
                    if len(tags_list) > 1:
                        topic = tags_list[1] # e.g. Definite Integration
                        
                    # Fallback if subject is not valid (sometimes tags order varies)
                    valid_subjects = ["Physics", "Chemistry", "Mathematics", "Biology"]
                    if subject not in valid_subjects:
                        # Try to find a valid subject in the tags
                        for t in tags_list:
                            if t in valid_subjects:
                                subject = t
                                break

                    q = Question(
                        content=str(content), # Keep HTML/LaTeX
                        options=options_list,
                        correct_answer=correct_text,
                        subject=subject,
                        topic=topic,
                        difficulty="Medium", # Still missing in tags usually
                        exam_type=exam_type,
                        tags=tags_list, # Store full tags
                        solution=row.get('answer'), # Store solution
                        image_url=None
                    )
                    
                    batch.append(q)
                    
                    if len(batch) >= batch_size:
                        db.bulk_save_objects(batch)
                        db.commit()
                        total_ingested += len(batch)
                        print(f"  Ingested {total_ingested} questions...")
                        batch = []
                
                # Commit remaining
                if batch:
                    db.bulk_save_objects(batch)
                    db.commit()
                    total_ingested += len(batch)
                
                print(f"Finished {filename}. Total so far: {total_ingested}")
                
            except Exception as e:
                print(f"Error processing {filename}: {e}")
                db.rollback()
                
        print(f"\nGRAND TOTAL INGESTED: {total_ingested}")
        
    finally:
        db.close()

if __name__ == "__main__":
    ingest()
