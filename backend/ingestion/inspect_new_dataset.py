from huggingface_hub import list_repo_files

def list_files():
    repo_id = "datavorous/entrance-exam-dataset"
    print(f"Listing files in {repo_id}...")
    try:
        files = list_repo_files(repo_id, repo_type="dataset")
        print(f"Total Files Found: {len(files)}")
        
        print("\n--- Files ---")
        for f in files:
            print(f)
            
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    list_files()
