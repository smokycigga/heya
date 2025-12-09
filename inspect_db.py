import sqlite3
import json


def inspect_db():
    conn = sqlite3.connect('test.db')
    cursor = conn.cursor()

    # Get count of questions
    cursor.execute("SELECT COUNT(*) FROM questions")
    count = cursor.fetchone()[0]
    print(f"Total questions: {count}")

    # Check content for base64 images
    cursor.execute(
        "SELECT COUNT(*) FROM questions WHERE content LIKE '%base64%' OR content LIKE '%data:image%'")
    base64_count = cursor.fetchone()[0]
    print(f"\nQuestions with base64 in content: {base64_count}")

    # Check options for base64 images
    cursor.execute(
        "SELECT COUNT(*) FROM questions WHERE options LIKE '%base64%' OR options LIKE '%data:image%'")
    options_base64_count = cursor.fetchone()[0]
    print(f"Questions with base64 in options: {options_base64_count}")

    # Get a sample question with base64
    cursor.execute(
        "SELECT id, content, options FROM questions WHERE content LIKE '%base64%' OR content LIKE '%data:image%' LIMIT 1")
    sample = cursor.fetchone()
    if sample:
        print(f"\nSample question with base64:")
        print(f"  ID: {sample[0]}")
        content = sample[1]
        if len(content) > 500:
            # Find the base64 part
            b64_start = content.find('base64')
            if b64_start > 0:
                print(
                    f"  Content (around base64): ...{content[b64_start-50:b64_start+100]}...")
            else:
                print(f"  Content (first 500): {content[:500]}...")
        else:
            print(f"  Content: {content}")

    # Also check for PNG/JPG markers
    cursor.execute(
        "SELECT COUNT(*) FROM questions WHERE content LIKE '%<img%' OR content LIKE '%.png%' OR content LIKE '%.jpg%'")
    img_tag_count = cursor.fetchone()[0]
    print(f"\nQuestions with img tags or image extensions: {img_tag_count}")

    # Sample question with images
    cursor.execute(
        "SELECT id, content FROM questions WHERE content LIKE '%<img%' LIMIT 1")
    sample2 = cursor.fetchone()
    if sample2:
        print(f"\nSample question with img tag:")
        print(f"  ID: {sample2[0]}")
        print(f"  Content (first 1000): {sample2[1][:1000]}")

    conn.close()


if __name__ == "__main__":
    inspect_db()
