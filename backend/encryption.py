import os
from cryptography.fernet import Fernet
from pathlib import Path

# In a real app, this should be stored securely (Keychain, environment variable).
# For this local lab, we'll store it in a .key file or generate it if missing.
KEY_FILE = Path("secret.key")

def load_or_generate_key():
    if KEY_FILE.exists():
        return KEY_FILE.read_bytes()
    else:
        key = Fernet.generate_key()
        KEY_FILE.write_bytes(key)
        return key

class EncryptionManager:
    def __init__(self):
        self.key = load_or_generate_key()
        self.cipher_suite = Fernet(self.key)

    def encrypt_value(self, plaintext: str) -> str:
        """Encrypts a plaintext string provided by the user."""
        if not plaintext:
            return ""
        # Fernet works with bytes
        encrypted_bytes = self.cipher_suite.encrypt(plaintext.encode('utf-8'))
        return encrypted_bytes.decode('utf-8')

    def decrypt_value(self, encrypted_text: str) -> str:
        """Decrypts a cyphertext string."""
        if not encrypted_text:
            return ""
        try:
            decrypted_bytes = self.cipher_suite.decrypt(encrypted_text.encode('utf-8'))
            return decrypted_bytes.decode('utf-8')
        except Exception:
            return "[DECRYPTION FAILED]"
