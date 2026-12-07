import secrets
import hashlib
import hmac
import os
from dotenv import load_dotenv

load_dotenv()

def generate_otp():
    return f"{secrets.randbelow(1000000):06d}"

def hash_otp(email, otp):
    return hmac.new(
        os.environ["OTP_SECRET"].encode(),
        f"{email}:{otp}".encode(),
        hashlib.sha256
    ).hexdigest()