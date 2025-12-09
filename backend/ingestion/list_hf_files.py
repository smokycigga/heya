from huggingface_hub import list_repo_files

def list_files():
    print("Listing files in Kratos-AI/pcmb-ots-dataset...")
    try:
        files = list_repo_files("Kratos-AI/pcmb-ots-dataset", repo_type="dataset")
        print(f"Found {len(files)} files.")
        
        # Filter for excel or csv
        metadata_files = [f for f in files if f.endswith('.xlsx') or f.endswith('.csv') or f.endswith('.xls')]
        
        print("\n--- Metadata Files ---")
        for f in metadata_files:
            print(f)
            
        # Print first 10 files just to see structure
        print("\n--- First 10 Files ---")
        for f in files[:10]:
            print(f)
            
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    list_files()
