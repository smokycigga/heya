from datasets import load_dataset

def inspect():
    print("Attempting to load dataset with trust_remote_code=True...")
    try:
        # Try loading without streaming first to see if it downloads
        ds = load_dataset("Kratos-AI/pcmb-ots-dataset", split="train", trust_remote_code=True)
        print(f"Dataset loaded! Size: {len(ds)}")
        print(ds[0])
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    inspect()
