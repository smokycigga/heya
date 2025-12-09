from huggingface_hub import hf_hub_download
import pandas as pd
import os

def inspect_excel():
    print("Downloading sample_PHY_n.xlsx...")
    file_path = hf_hub_download(repo_id="Kratos-AI/pcmb-ots-dataset", filename="sample_PHY_n.xlsx", repo_type="dataset")
    print(f"Downloaded to: {file_path}")
    
    print("Reading Excel file...")
    df = pd.read_excel(file_path)
    
    print("\n--- Columns ---")
    print(df.columns.tolist())
    
    print("\n--- First Row ---")
    print(df.iloc[0].to_dict())
    
    print(f"\n--- Total Rows: {len(df)} ---")

if __name__ == "__main__":
    inspect_excel()
