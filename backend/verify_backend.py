import requests
import json
import time

BASE_URL = "http://localhost:8000"

def test_api():
    print("--- Starting Backend Verification ---")
    
    # 1. Check Root
    try:
        r = requests.get(f"{BASE_URL}/")
        print(f"Root: {r.status_code} - {r.json()}")
    except Exception as e:
        print(f"Failed to connect: {e}")
        return

    # 2. Add Weak Password
    print("\n[TEST] Adding Weak Password (reuse test 1)...")
    payload_weak = {
        "service": "netflix",
        "username": "user",
        "password": "password123"
    }
    r = requests.post(f"{BASE_URL}/passwords", json=payload_weak)
    print(f"Response: {r.status_code}")
    if r.status_code == 200:
        data = r.json()
        print(f"Analysis: {json.dumps(data['analysis'], indent=2)}")
        print(f"AI Explanation: {data['ai_explanation']}")

    # 3. Add Reused Password
    print("\n[TEST] Adding Reused Password (reuse test 2)...")
    payload_reuse = {
        "service": "facebook",
        "username": "user",
        "password": "password123" # SAME PASSWORD
    }
    r = requests.post(f"{BASE_URL}/passwords", json=payload_reuse)
    print(f"Response: {r.status_code}")
    if r.status_code == 200:
        data = r.json()
        print(f"Reuse Detected? {data['analysis']['is_reused']}")

    # 4. Check Impact Graph
    print("\n[TEST] Checking Impact Graph for 'netflix'...")
    r = requests.get(f"{BASE_URL}/impact/netflix")
    print(f"Response: {r.status_code}")
    print(f"Impact: {r.json()}")

    # 5. Check Dashboard Stats
    print("\n[TEST] Checking Dashboard Stats...")
    r = requests.get(f"{BASE_URL}/dashboard/stats")
    print(f"Stats: {r.json()}")

    print("\n--- Verification Complete ---")

if __name__ == "__main__":
    test_api()
