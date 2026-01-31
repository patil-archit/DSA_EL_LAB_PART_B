import time
import os
from vault_logic import PasswordVault

def test_expiry_logic():
    print("--- Testing Expiry Logic ---")
    
    # Use a temporary file for testing
    if os.path.exists("test_vault.json"):
        os.remove("test_vault.json")
        
    vault = PasswordVault()
    vault.VAULT_FILE = "test_vault.json" # Override file
    vault.vault = {} # Clear memory
    
    # Add a dummy password
    vault.add_password("test_service", "user", "pass")
    entry = vault.vault["test_service"]
    
    print(f"Initial Status: {entry.status}")
    assert entry.status == "Active"
    
    # CASE 1: Active (> 7 days)
    # Default is 90 days, so it is already Active.
    vault.check_and_update_expiries()
    print(f"Check 1 (Active): {entry.status}")
    assert entry.status == "Active"
    
    # CASE 2: Expiring Soon (within 7 days)
    # Set expiry to now + 3 days
    entry.expiry_at = time.time() + (3 * 24 * 3600)
    vault.check_and_update_expiries()
    print(f"Check 2 (Expiring Soon): {entry.status}")
    assert entry.status == "Expiring Soon"
    
    # CASE 3: Expired (past)
    # Set expiry to now - 1 day
    entry.expiry_at = time.time() - (24 * 3600)
    vault.check_and_update_expiries()
    print(f"Check 3 (Expired): {entry.status}")
    assert entry.status == "Expired"
    
    # Cleanup
    if os.path.exists("test_vault.json"):
        os.remove("test_vault.json")
        
    print("--- Test Passed ---")

if __name__ == "__main__":
    test_expiry_logic()
