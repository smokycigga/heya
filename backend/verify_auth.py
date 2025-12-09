import requests
import uuid

BASE_URL = "http://localhost:8006"

def verify_auth():
    email = f"test_user_{uuid.uuid4()}@example.com"
    password = "securepassword123"
    full_name = "Test User"

    print(f"1. Registering user: {email}")
    try:
        r = requests.post(f"{BASE_URL}/register", json={
            "email": email,
            "password": password,
            "full_name": full_name
        })
        if r.status_code != 200:
            print(f"❌ Registration failed: {r.text}")
            return
        print("✅ Registration successful")
    except Exception as e:
        print(f"❌ Registration error: {e}")
        return

    print("2. Logging in")
    token = None
    try:
        r = requests.post(f"{BASE_URL}/token", data={
            "username": email,
            "password": password
        })
        if r.status_code != 200:
            print(f"❌ Login failed: {r.text}")
            return
        data = r.json()
        token = data.get("access_token")
        print(f"✅ Login successful. Token: {token[:10]}...")
    except Exception as e:
        print(f"❌ Login error: {e}")
        return

    print("3. Accessing protected route (/users/me)")
    try:
        headers = {"Authorization": f"Bearer {token}"}
        r = requests.get(f"{BASE_URL}/users/me", headers=headers)
        if r.status_code != 200:
            print(f"❌ Protected route failed: {r.text}")
            return
        user_data = r.json()
        if user_data["email"] == email:
            print("✅ Protected route verified user identity")
        else:
            print("❌ User identity mismatch")
    except Exception as e:
        print(f"❌ Protected route error: {e}")

if __name__ == "__main__":
    verify_auth()
