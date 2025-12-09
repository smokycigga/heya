import sqlite3
import re
import os
import pathlib
import time

project_root = pathlib.Path(__file__).parent.parent
DB_PATH = str(project_root / 'test.db')

def fix_mojibake_db():
    if not os.path.exists(DB_PATH):
        print("Database not found")
        return

    conn = sqlite3.connect(DB_PATH, timeout=30.0, isolation_level='DEFERRED')
    conn.execute("PRAGMA journal_mode=WAL")
    conn.execute("PRAGMA synchronous=NORMAL")
    cursor = conn.cursor()

    print("Scanning for ALL Mojibake patterns...")
    
    cursor.execute("SELECT id, content, options, correct_answer, solution FROM questions")
    rows = cursor.fetchall()
    
    def fix_string(s):
        if not s: 
            return s
        
        # Step 1: Fix literal unicode escapes like \\u00e2
        if '\\u' in s:
            try:
                s = re.sub(r'\\u([0-9a-fA-F]{4})', lambda m: chr(int(m.group(1), 16)), s)
            except:
                pass
        
        # Step 2: Try global CP1252->UTF-8 fix (fastest for pure mojibake)
        try:
            return s.encode('cp1252').decode('utf-8')
        except (UnicodeEncodeError, UnicodeDecodeError):
            pass
        
        # Step 3: Comprehensive regex-based fix for mixed content
        # This catches ALL possible UTF-8 sequences that were decoded as CP1252/Latin-1
        
        def repair_chunk(m):
            chunk = m.group(0)
            try:
                return chunk.encode('cp1252').decode('utf-8')
            except:
                # Try latin-1 as fallback
                try:
                    return chunk.encode('latin-1').decode('utf-8')
                except:
                    return chunk
        
        # UTF-8 2-byte sequences when decoded as CP1252 start with chars in range À-ß (0xC0-0xDF)
        # Followed by continuation byte that becomes char in range €-¿ (0x80-0xBF in CP1252)
        # Pattern: [À-ß][€-¿] - but we use a broader range to catch edge cases
        s = re.sub(r'[À-ÿ][\x80-\xbf]', repair_chunk, s, flags=re.DOTALL)
        
        # UTF-8 3-byte sequences start with à-ï (0xE0-0xEF), most commonly â (0xE2)
        # Followed by TWO continuation bytes
        s = re.sub(r'[à-ï][\x80-\xbf][\x80-\xbf]', repair_chunk, s, flags=re.DOTALL)
        
        # UTF-8 4-byte sequences start with ð-÷ (0xF0-0xF7) - rare but possible
        s = re.sub(r'[ð-÷][\x80-\xbf][\x80-\xbf][\x80-\xbf]', repair_chunk, s, flags=re.DOTALL)
        
        # Step 4: Handle cases where 0x80-0x9F bytes are undefined in CP1252
        # These need explicit replacements as encode('cp1252') fails
        explicit_fixes = [
            # Superscripts (0x81 byte is undefined in CP1252)
            ('â\x81º', '⁺'), ('â\x81»', '⁻'), ('â\x81°', '⁰'),
            ('â\x81¹', '⁹'), ('â\x81´', '⁴'), ('â\x81µ', '⁵'),
            ('â\x81¶', '⁶'), ('â\x81·', '⁷'), ('â\x81¸', '⁸'),
            # Invisible operators
            ('â\x81¡', ''), ('â\x81¢', ''), ('â\x81£', ''),
            # Math symbols with 0x89 byte
            ('â\x89¡', '≡'), ('â\x89ˆ', '≈'), ('â\x89¤', '≤'),
            ('â\x89¥', '≥'), ('â\x89 ', '≠'), ('â\x88\x88', '∈'),
            # Arrows with 0x87 byte  
            ('â\x87Œ', '⇌'), ('â\x87\x92', '⇒'), ('â\x87\x90', '⇐'),
            ('â\x87\x94', '⇔'),
        ]
        for bad, good in explicit_fixes:
            if bad in s:
                s = s.replace(bad, good)
        
        return s
    
    fixed_count = 0
    batch_size = 100
    batch = []
    
    for row in rows:
        q_id, content, options, answer, solution = row
        
        new_content = content
        new_options = options
        new_answer = answer
        new_solution = solution
        changed = False

        if content:
            fixed = fix_string(content)
            if fixed != content:
                new_content = fixed
                changed = True
        
        if options:
            fixed = fix_string(options)
            if fixed != options:
                new_options = fixed
                changed = True
                
        if answer:
            fixed = fix_string(answer)
            if fixed != answer:
                new_answer = fixed
                changed = True

        if solution:
            fixed = fix_string(solution)
            if fixed != solution:
                new_solution = fixed
                changed = True
        
        if changed:
            batch.append((new_content, new_options, new_answer, new_solution, q_id))
            
            if len(batch) >= batch_size:
                try:
                    cursor.executemany(
                        "UPDATE questions SET content=?, options=?, correct_answer=?, solution=? WHERE id=?",
                        batch
                    )
                    conn.commit()
                    fixed_count += len(batch)
                    print(f"  Fixed {fixed_count} rows...")
                except Exception as e:
                    print(f"  Batch error: {e}")
                    conn.rollback()
                batch = []
                time.sleep(0.05)
    
    if batch:
        try:
            cursor.executemany(
                "UPDATE questions SET content=?, options=?, correct_answer=?, solution=? WHERE id=?",
                batch
            )
            conn.commit()
            fixed_count += len(batch)
        except Exception as e:
            print(f"Final batch error: {e}")
            conn.rollback()

    if fixed_count > 0:
        print(f"Database Mojibake repaired. Total: {fixed_count} rows.")
    else:
        print("No remaining Mojibake found - database is clean!")

    conn.close()

if __name__ == "__main__":
    fix_mojibake_db()
