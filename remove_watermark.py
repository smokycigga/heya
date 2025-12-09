"""
Watermark Removal Script - Final "Advanced Signal Isolation" Version
Removes "MARKS" watermark and logo from question images.

Based on precise analysis:
- Watermark color: H=90-130 (Teal/Blue), S=4-80 (Very Low Saturation), V=180-255 (Light)
- Diagram lines: BLACK (low V), preserved strict V<100
- Background: WHITE (S<4, V>240), preserved
"""
import cv2
import numpy as np
import base64
import re
import sqlite3
import requests
import os
import sys

def decode_base64_image(base64_string):
    """Decode base64 string to OpenCV image."""
    try:
        if 'base64,' in base64_string:
            base64_string = base64_string.split('base64,')[1]
        img_data = base64.b64decode(base64_string)
        nparr = np.frombuffer(img_data, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        return img
    except Exception as e:
        print(f"Error decoding base64: {e}")
        return None


def encode_image_base64(img, format='png'):
    """Encode OpenCV image to base64 string."""
    _, buffer = cv2.imencode(f'.{format}', img)
    base64_str = base64.b64encode(buffer).decode('utf-8')
    return f"data:image/{format};base64,{base64_str}"


def download_image(url):
    """Download image from URL and return as OpenCV image."""
    try:
        response = requests.get(url, timeout=10)
        if response.status_code == 200:
            nparr = np.frombuffer(response.content, np.uint8)
            img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
            return img
    except Exception as e:
        print(f"Error downloading {url}: {e}")
    return None


def remove_watermark(img):
    """
    Remove the watermark using Hybrid "Smart Signal Isolation".
    
    Logic:
    1. Check Saturation.
       - If Low (Mean S < 15): It's likely a B&W schematic. Use "Nuclear" Binarization.
       - If High (Mean S >= 15): It likely contains colored diagrams. Use Color Masking.
    """
    if img is None:
        return None, None
        
    hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
    
    # Check Average Saturation
    mean_s = np.mean(hsv[:, :, 1])
    
    # === PATH A: B&W SCHEMATICS (Use Global Thresholding) ===
    if mean_s < 15:
        # User requested "remove background logo" + "clean result"
        # Since it's grayscale, we can use simple thresholding to force white background
        gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
        
        # Threshold at 175:
        # - Watermark (Value ~180-220) becomes WHITE
        # - Lines (Value < 50) become BLACK
        # - Background (Value > 240) stays WHITE
        _, result_gray = cv2.threshold(gray, 175, 255, cv2.THRESH_BINARY)
        
        # Convert back to BGR for consistency
        result = cv2.cvtColor(result_gray, cv2.COLOR_GRAY2BGR)
        
        # Create a dummy mask for reporting (diff between src and dst)
        diff = cv2.absdiff(img, result)
        mask = cv2.cvtColor(diff, cv2.COLOR_BGR2GRAY)
        _, mask = cv2.threshold(mask, 1, 255, cv2.THRESH_BINARY)
        
        return result, mask

    # === PATH B: COLORED IMAGES (Use Precise Color Masking) ===
    else:
        # H: 90-130 (Teal/Blue)
        # S: 4-80 (Low Saturation)
        # V: 180-255 (Light)
        lower1 = np.array([90, 4, 180])
        upper1 = np.array([130, 80, 255])
        mask1 = cv2.inRange(hsv, lower1, upper1)

        lower2 = np.array([80, 40, 150])
        upper2 = np.array([120, 180, 255])
        mask2 = cv2.inRange(hsv, lower2, upper2)

        mask = cv2.bitwise_or(mask1, mask2)

        kernel = np.ones((2, 2), np.uint8)
        mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, kernel)
        mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, kernel)
        mask = cv2.dilate(mask, kernel, iterations=1)

        result = img.copy()
        result[mask > 0] = [255, 255, 255]

        return result, mask


# Helper function to call remove_watermark from regex replacement
def helper_replace_image(match):
    base64_data = match.group(0)
    try:
        img = decode_base64_image(base64_data)
        if img is not None:
            processed, _ = remove_watermark(img)
            if processed is not None:
                return encode_image_base64(processed, 'png')
    except Exception as e:
        print(f"Error processing image: {e}")
    return base64_data


def process_content_images(content):
    """Process all base64 images in HTML content."""
    pattern = r'data:image/(png|jpeg|jpg);base64,[A-Za-z0-9+/=]+'
    # Use the helper function defined in global scope
    return re.sub(pattern, helper_replace_image, content)


def process_database(db_path, dry_run=True):
    """Process all questions with base64 images in the database."""
    print(f"Connecting to database: {db_path}")
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()

    try:
        cursor.execute(
            "SELECT id, content FROM questions WHERE content LIKE '%base64%'"
        )
        content_rows = cursor.fetchall()
        print(f"Found {len(content_rows)} questions with base64 in content")

        cursor.execute(
            "SELECT id, options FROM questions WHERE options LIKE '%base64%'"
        )
        options_rows = cursor.fetchall()
        print(f"Found {len(options_rows)} questions with base64 in options")

        cursor.execute(
            "SELECT id, solution FROM questions WHERE solution LIKE '%base64%'"
        )
        solution_rows = cursor.fetchall()
        print(f"Found {len(solution_rows)} questions with base64 in solution")
    except Exception as e:
        print(f"Database error: {e}")
        # Just return if table not found
        return

    processed_count = 0

    for row in content_rows:
        q_id, content = row
        new_content = process_content_images(content)
        if new_content != content:
            if not dry_run:
                cursor.execute(
                    "UPDATE questions SET content = ? WHERE id = ?",
                    (new_content, q_id)
                )
            processed_count += 1
            if processed_count % 10 == 0:
                print(f"Processed {processed_count} items...")
                
    for row in options_rows:
        q_id, options = row
        new_options = process_content_images(options)
        if new_options != options:
            if not dry_run:
                cursor.execute(
                    "UPDATE questions SET options = ? WHERE id = ?",
                    (new_options, q_id)
                )
            processed_count += 1

    for row in solution_rows:
        q_id, solution = row
        new_solution = process_content_images(solution)
        if new_solution != solution:
            if not dry_run:
                cursor.execute(
                    "UPDATE questions SET solution = ? WHERE id = ?",
                    (new_solution, q_id)
                )
            processed_count += 1

    if not dry_run:
        conn.commit()
        print(f"\nCommitted {processed_count} updates to database")
    else:
        print(f"\n[DRY RUN] Would update {processed_count} questions")

    conn.close()
    return processed_count


def process_row_content(row, column_name='content'):
    """
    Process a single DB row's HTML content.
    Finds all 'http' images, downloads, cleans, and replaces with Base64.
    """
    q_id, content = row
    if not content:
        return None

    # Regex to find src="http..."
    # We use a non-greedy match for the quote to handle single or double quotes
    pattern = r'src=["\'](http[^"\']+)["\']'
    
    # We need to find all matches, process them, and replace.
    # Because replacing invalidates indices, it's easier to find unique URLs, 
    # process them, and then string replace.
    urls = re.findall(pattern, content)
    unique_urls = set(urls)
    
    if not unique_urls:
        return None
        
    replacements = {}
    
    for url in unique_urls:
        # Check if it's likely an image (optional, but safe)
        # downloading will confirm anyway
        try:
            img = download_image(url)
            if img is None:
                continue
                
            # Smart Remove
            cleaned, _ = remove_watermark(img)
            if cleaned is None:
                continue
            
            # Encode
            b64 = encode_image_base64(cleaned, 'png')
            replacements[url] = b64
        except Exception as e:
            print(f"Error processing URL {url}: {e}")
            continue
            
    if not replacements:
        return None
        
    # Apply replacements
    new_content = content
    for url, b64 in replacements.items():
        # Replace matches carefully
        # We replace the content inside src quotes.
        # But regex matched the URL.
        # Simple replace is risky if URL appears in text, but unlikely for full URLs.
        new_content = new_content.replace(url, b64)
        
    if new_content != content:
        return (q_id, new_content)
    return None


def process_embedded_urls(db_path, dry_run=True, max_workers=20):
    """
    Process 'content' and 'options' to find, download, and embed external HTTP images.
    """
    import concurrent.futures
    import time
    
    print(f"Connecting to database: {db_path}")
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    
    # 1. Process CONTENT column
    try:
        # Escape single quotes by doubling them in SQL: 'src=''http'
        cursor.execute("SELECT id, content FROM questions WHERE content LIKE '%src=\"http%' OR content LIKE '%src=''http%'")
        rows = cursor.fetchall()
        print(f"Found {len(rows)} questions with HTTP images in CONTENT")
    except Exception as e:
        print(f"DB Error: {e}")
        rows = []
        
    if rows:
        print("Processing CONTENT images...")
        process_batch(db_path, rows, 'content', dry_run, max_workers)

    # 2. Process OPTIONS column
    try:
        cursor.execute("SELECT id, options FROM questions WHERE options LIKE '%src=\"http%' OR options LIKE '%src=''http%'")
        rows = cursor.fetchall()
        print(f"\nFound {len(rows)} questions with HTTP images in OPTIONS")
    except Exception as e:
        print(f"DB Error: {e}")
        rows = []
            
    if rows:
        print("Processing OPTIONS images...")
        process_batch(db_path, rows, 'options', dry_run, max_workers)

    # 3. Process SOLUTION column
    try:
        cursor.execute("SELECT id, solution FROM questions WHERE solution LIKE '%src=\"http%' OR solution LIKE '%src=''http%'")
        rows = cursor.fetchall()
        print(f"\nFound {len(rows)} questions with HTTP images in SOLUTION")
    except Exception as e:
        print(f"DB Error: {e}")
        rows = []
            
    if rows:
        print("Processing SOLUTION images...")
        process_batch(db_path, rows, 'solution', dry_run, max_workers)
        
    conn.close()


def process_batch(db_path, rows, column, dry_run, max_workers):
    import concurrent.futures
    import time
    
    updates = []
    start_time = time.time()
    total = len(rows)
    
    with concurrent.futures.ThreadPoolExecutor(max_workers=max_workers) as executor:
        # Submit task for each row
        # process_row_content returns (id, new_content) or None
        future_to_id = {executor.submit(process_row_content, row, column): row[0] for row in rows}
        
        for i, future in enumerate(concurrent.futures.as_completed(future_to_id)):
            res = future.result()
            if res:
                updates.append(res)
            
            if (i + 1) % 50 == 0:
                print(f"Scanned {i + 1}/{total} rows... ({len(updates)} updates ready)")

    print(f"Finished scanning {column}. Prepared {len(updates)} updates.")
    
    if not dry_run and updates:
        print(f"Committing {len(updates)} updates to {column}...")
        conn = sqlite3.connect(db_path)
        cursor = conn.cursor()
        cursor.executemany(f"UPDATE questions SET {column} = ? WHERE id = ?", [(c, i) for i, c in updates]) # Reversed tuple for SQL
        conn.commit()
        conn.close()
        print(f"Done in {time.time() - start_time:.2f}s")
    elif dry_run:
        print(f"[DRY RUN] Would commit {len(updates)} updates")


def test_on_sample(image_path, output_dir=None):
    """Test watermark removal on a sample image."""
    img = cv2.imread(image_path)
    if img is None:
        print(f"Could not read image: {image_path}")
        return

    print(f"Processing: {image_path}")
    print(f"Image size: {img.shape[1]}x{img.shape[0]}")

    result, mask = remove_watermark(img)

    if output_dir is None:
        output_dir = os.path.dirname(image_path)

    base = os.path.splitext(os.path.basename(image_path))[0]

    cv2.imwrite(os.path.join(output_dir, f"{base}_cleaned_final.png"), result)
    cv2.imwrite(os.path.join(output_dir, f"{base}_mask_final.png"), mask)

    detected_pixels = np.sum(mask > 0)
    total_pixels = img.shape[0] * img.shape[1]
    pct = 100 * detected_pixels / total_pixels
    
    print(f"Detected {detected_pixels} watermark pixels ({pct:.2f}% of image)")
    print(f"\nSaved to {output_dir}:")
    print(f"  - {base}_cleaned_final.png")
    print(f"  - {base}_mask_final.png")


if __name__ == "__main__":
    import sys

    if len(sys.argv) > 1:
        if sys.argv[1] == "--test":
            if len(sys.argv) > 2:
                test_on_sample(sys.argv[2])
            else:
                print("Usage: python remove_watermark.py --test <image_path>")
        elif sys.argv[1] == "--process":
            # Default to checking root test.db if not provided
            default_db = r"c:\Users\ADMIN\Downloads\e-2-pi-3-main\test.db"
            db_path = sys.argv[2] if len(sys.argv) > 2 and not sys.argv[2].startswith("--") else default_db
            
            dry_run = "--commit" not in sys.argv
            
            # 1. Base64
            print("--- Processing Base64 Images ---")
            process_database(db_path, dry_run=dry_run)
            
            # 2. HTTP URLs
            print("\n--- Processing External URL Images ---")
            process_embedded_urls(db_path, dry_run=dry_run)
    else:
        print("Watermark Removal Tool (Advanced Signal Isolation)")
        print("Usage:")
        print("  --test <image_path>")
        print("  --process [db_path] [--commit]")
