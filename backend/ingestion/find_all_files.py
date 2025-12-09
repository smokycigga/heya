from huggingface_hub import list_repo_files

def list_all():
    print("Listing ALL files in Kratos-AI/pcmb-ots-dataset...")
    try:
        files = list_repo_files("Kratos-AI/pcmb-ots-dataset", repo_type="dataset")
        print(f"Total Files Found: {len(files)}")
        
        # Check for parquet, zip, tar, jsonl
        large_files = [f for f in files if f.endswith(('.parquet', '.json', '.jsonl', '.zip', '.tar', '.gz'))]
        
        print("\n--- Potential Large Data Files ---")
        for f in large_files:
            print(f)
            
        if not large_files:
            print("No obvious large data files found.")
            
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    list_all()
