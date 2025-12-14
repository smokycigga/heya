
import sqlite3
import re
import json

def normalize(s):
    if not s:
        return ""
    # Strip HTML tags first
    s = re.sub(r'<[^>]+>', '', s)
    # Then standard normalization
    return re.sub(r'[\s\\$]+', '', s).lower()

def debug_matcher():
    conn = sqlite3.connect('test.db')
    cursor = conn.cursor()
    
    cursor.execute("SELECT id, content, options, correct_answer FROM questions LIMIT 20")
    rows = cursor.fetchall()
    
    print(f"{'ID':<6} | {'Match?':<6} | {'Method':<20} | {'Details'}")
    print("-" * 100)
    
    for row in rows:
        q_id, content, options_raw, correct_answer_raw = row
        
        try:
            options = json.loads(options_raw)
        except:
            options = []
            
        # Logic from main.py
        correct_content = correct_answer_raw
        match = re.search(r'correct answer is[:\s]*(.+)', correct_answer_raw, re.IGNORECASE | re.DOTALL)
        if match:
            correct_content = match.group(1).strip()
            
        norm_correct = normalize(correct_content)
        
        match_found = False
        method = "None"
        matched_idx = -1
        
        # 1. Try Content Match
        for i, opt in enumerate(options):
            opt_text = opt if isinstance(opt, str) else str(opt)
            norm_opt = normalize(opt_text)
            
            if norm_opt and norm_correct and (norm_opt == norm_correct or norm_correct in norm_opt or norm_opt in norm_correct):
                match_found = True
                method = "Content Match"
                matched_idx = i
                break
                
        # 2. Try Letter Match (Fallback mentioned in ingestion logic? No, only main.py logic here)
        # But wait, main.py DOES NOT have a letter fallback for the CORRECT answer, only for the USER answer.
        # Let's see if the correct answer IS a letter.
        if not match_found:
             if len(norm_correct) == 1 and norm_correct in "abcd":
                 # It might be a letter index?
                 pass

        status = "PASS" if match_found else "FAIL"
        print(f"{q_id:<6} | {status:<6} | {method:<20} | Correct: {correct_content[:30]}...")
        
        if not match_found:
            print(f"      [DEBUG] Norm Correct: {norm_correct[:50]}...")
            for i, opt in enumerate(options):
                opt_text = opt if isinstance(opt, str) else str(opt)
                print(f"      [DEBUG] Opt {i}: {normalize(opt_text)[:50]}...")

    conn.close()

if __name__ == "__main__":
    debug_matcher()
