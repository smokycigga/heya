from huggingface_hub import hf_hub_download
import pandas as pd

def inspect_parquet():
    repo_id = "datavorous/entrance-exam-dataset"
    filename = "search_MAIN.parquet"
    
    print(f"Downloading {filename}...")
    file_path = hf_hub_download(repo_id=repo_id, filename=filename, repo_type="dataset")
    
    print("Reading Parquet file...")
    df = pd.read_parquet(file_path)
    
    print("\n--- Columns ---")
    print(df.columns.tolist())
    
    print("\n--- First Row ---")
    print(df.iloc[0].to_dict())
    
    print(f"\n--- Total Rows in {filename}: {len(df)} ---")

if __name__ == "__main__":
    inspect_parquet()
