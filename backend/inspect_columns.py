
import pandas as pd
from huggingface_hub import hf_hub_download

REPO_ID = "datavorous/entrance-exam-dataset"
FILENAME = "search_MAIN.parquet"

try:
    file_path = hf_hub_download(repo_id=REPO_ID, filename=FILENAME, repo_type="dataset")
    df = pd.read_parquet(file_path)
    print("Columns:", df.columns.tolist())
    print("First row sample:", df.iloc[0].to_dict())
except Exception as e:
    print(f"Error: {e}")
