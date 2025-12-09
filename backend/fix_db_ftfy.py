import sqlite3
import os
import ftfy

DB_PATH = 'test.db'

def fix_with_ftfy():
    if not os.path.exists(DB_PATH):
        print("Database not found")
        return

    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()

    print("Running FTFY (Fix Text For You) on database...")
    
    # We scan ALL questions because ftfy is safe to run on valid text too.
    cursor.execute("SELECT id, content, options, correct_answer FROM questions")
    rows = cursor.fetchall()
    
    updates = []
    
    print(f"Scanning {len(rows)} rows...")

    for row in rows:
        q_id, content, options, answer = row
        
        new_content = content
        new_options = options
        new_answer = answer
        changed = False

        if content:
            # ftfy.fix_text defaults are usually good: normalization=True, uncurl_quotes=True...
            # fix_encoding=True is the main star.
            fixed_c = ftfy.fix_text(content)
            if fixed_c != content:
                # Double check we didn't just normalize quotes if we don't want to?
                # Actually normalization is good for consistency.
                new_content = fixed_c
                changed = True
        
        if options:
            fixed_o = ftfy.fix_text(options)
            if fixed_o != options:
                new_options = fixed_o
                changed = True

        if answer:
            fixed_a = ftfy.fix_text(answer)
            if fixed_a != answer:
                new_answer = fixed_a
                changed = True

        if changed:
            updates.append((new_content, new_options, new_answer, q_id))

    if updates:
        print(f"Applying FTFY fixes to {len(updates)} rows...")
        cursor.executemany(
            "UPDATE questions SET content=?, options=?, correct_answer=? WHERE id=?",
            updates
        )
        conn.commit()
        print("Database successfully repaired with FTFY library.")
    else:
        print("FTFY found no issues to fix.")

    conn.close()

if __name__ == "__main__":
    fix_with_ftfy()
