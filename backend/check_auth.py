"""
Run this from the backend folder: python check_auth.py
Creates a test user in Supabase and verifies login. Requires SUPABASE_URL and SUPABASE_SERVICE_KEY in .env.
"""
import sys
from db import table_select_one, table_insert, uuid4_str
from auth_jwt import hash_password, verify_password

TEST_EMAIL = "testlogin@school.edu"
TEST_PASSWORD = "testpass123"

def main():
    print("Using Supabase from config (see config.py / .env)...")
    row = table_select_one("users", email=TEST_EMAIL.lower())
    if row:
        print(f"Found existing user: {row['email']} (id={row['id'][:8]}...)")
        stored_hash = row["password_hash"]
    else:
        print("Creating new test user...")
        uid = uuid4_str()
        table_insert(
            "users",
            {
                "id": uid,
                "email": TEST_EMAIL.lower(),
                "password_hash": hash_password(TEST_PASSWORD),
                "full_name": "Test User",
                "school_id": "a0000000-0000-0000-0000-000000000001",
                "role": "student",
            },
        )
        print(f"Created user: {TEST_EMAIL}")
        row = table_select_one("users", id=uid)
        stored_hash = row["password_hash"]

    print("\nChecking password verification...")
    ok = verify_password(TEST_PASSWORD, stored_hash)
    if ok:
        print("OK: verify_password(testpass123, stored_hash) succeeded.")
        print("\n>>> Use these credentials to sign in:")
        print(f"    Email:    {TEST_EMAIL}")
        print(f"    Password: {TEST_PASSWORD}")
        return 0
    else:
        print("FAIL: verify_password returned False. Hash may be corrupted or from a different password.")
        return 1


if __name__ == "__main__":
    sys.exit(main())
