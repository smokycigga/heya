import pandas as pd
from huggingface_hub import hf_hub_download

def inspect_tags():
    repo_id = "datavorous/entrance-exam-dataset"
    filename = "search_MAIN.parquet"
    
    print(f"Downloading {filename}...")
    file_path = hf_hub_download(repo_id=repo_id, filename=filename, repo_type="dataset")
    
    df = pd.read_parquet(file_path)
    
    print("\n--- Sample Tags ---")
    # Print first 20 non-null tags
    count = 0
    for tags in df['tags']:
        if tags and len(str(tags)) > 2:
            print(tags)
            count += 1
            if count >= 20: break

if __name__ == "__main__":
    inspect_tags()
