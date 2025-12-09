import asyncio
import websockets
import json
import requests
import threading
import time

BASE_URL = "http://localhost:8005"
WS_URL = "ws://localhost:8005/ws/1"

async def listen():
    print(f"Connecting to {WS_URL}...")
    async with websockets.connect(WS_URL) as websocket:
        print("Connected! Waiting for messages...")
        while True:
            try:
                message = await asyncio.wait_for(websocket.recv(), timeout=10)
                print(f"Received: {message}")
                data = json.loads(message)
                if data.get("type") == "TEST_RESULT":
                    print("Test Result Received! Verification Successful.")
                    return
            except asyncio.TimeoutError:
                print("Timeout waiting for message.")
                return

def trigger_submission():
    time.sleep(2) # Wait for WS connection
    print("Triggering test submission...")
    
    # Generate
    r = requests.post(f"{BASE_URL}/generate_test", json={"subject": "PHY", "num_questions": 2, "exam_type": "JEE Main"})
    data = r.json()
    questions = data.get("questions", [])
    
    # Submit
    answers = [{"question_id": q["id"], "selected_option": "A"} for q in questions]
    submit_payload = {"user_id": 1, "answers": answers, "exam_type": "JEE Main"}
    
    r = requests.post(f"{BASE_URL}/submit_test", json=submit_payload)
    print(f"Submission status: {r.status_code}")

async def main():
    # Start submission in a separate thread
    t = threading.Thread(target=trigger_submission)
    t.start()
    
    # Listen for WS message
    await listen()
    t.join()

if __name__ == "__main__":
    asyncio.run(main())
