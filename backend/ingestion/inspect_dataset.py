from datasets import load_dataset

def inspect():
    print("Loading dataset...")
    # Trust remote code is sometimes needed, but let's try without first or with it if needed.
    # The dataset card didn't specify a config, so we load the default.
    ds = load_dataset("Kratos-AI/pcmb-ots-dataset", split="train", streaming=True)
    
    print("Dataset loaded. Fetching first example...")
    first_example = next(iter(ds))
    
    print("\n--- First Example Keys ---")
    print(first_example.keys())
    
    print("\n--- First Example Content ---")
    for k, v in first_example.items():
        # Truncate long values
        val_str = str(v)
        if len(val_str) > 100:
            val_str = val_str[:100] + "..."
        print(f"{k}: {val_str}")

if __name__ == "__main__":
    inspect()
