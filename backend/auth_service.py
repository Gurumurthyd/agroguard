"""
AgroGuard - Authentication & Security Service
================================================
Provides:
- Secure PBKDF2 password hashing & verification (HMAC-SHA256, 100k iterations)
- HMAC-SHA256 JWT creation and validation
- Cryptographic 6-digit numeric OTP generation
- Email dispatch (SMTP / SendGrid with console log & dev fallback)
"""

import os
import time
import json
import base64
import hmac
import hashlib
import secrets
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from typing import Dict, Any, Tuple, Optional

try:
    from dotenv import load_dotenv
    load_dotenv(override=True)
except ImportError:
    pass

JWT_SECRET = os.getenv("JWT_SECRET", "agroguard_jwt_secret_key_2026_super_secure_hash")

# -------------------------------------------------------------------
# Password Security (PBKDF2 SHA256)
# -------------------------------------------------------------------
def hash_password(password: str) -> Tuple[str, str]:
    """Generate a random 16-byte salt and hash the password with PBKDF2 HMAC SHA256."""
    salt_bytes = secrets.token_bytes(16)
    salt_hex = salt_bytes.hex()
    pwd_bytes = password.encode('utf-8')
    key = hashlib.pbkdf2_hmac('sha256', pwd_bytes, salt_bytes, 100000)
    return key.hex(), salt_hex


def verify_password(password: str, stored_hash: str, stored_salt: str) -> bool:
    """Verify password against stored hash and salt."""
    try:
        salt_bytes = bytes.fromhex(stored_salt)
        pwd_bytes = password.encode('utf-8')
        calculated_key = hashlib.pbkdf2_hmac('sha256', pwd_bytes, salt_bytes, 100000)
        return hmac.compare_digest(calculated_key.hex(), stored_hash)
    except Exception:
        return False


# -------------------------------------------------------------------
# JWT Token Generation & Verification (Pure Standard Library HMAC)
# -------------------------------------------------------------------
def _b64_url_encode(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b'=').decode('utf-8')


def create_jwt_token(payload: Dict[str, Any], expires_in_seconds: int = 86400) -> str:
    """Create a signed JWT token valid for specified duration (default 24h)."""
    header = {"alg": "HS256", "typ": "JWT"}
    header_json = json.dumps(header, separators=(',', ':')).encode('utf-8')
    header_b64 = _b64_url_encode(header_json)

    token_payload = dict(payload)
    token_payload["iat"] = int(time.time())
    token_payload["exp"] = int(time.time()) + expires_in_seconds

    payload_json = json.dumps(token_payload, separators=(',', ':')).encode('utf-8')
    payload_b64 = _b64_url_encode(payload_json)

    signature_input = f"{header_b64}.{payload_b64}".encode('utf-8')
    signature = hmac.new(JWT_SECRET.encode('utf-8'), signature_input, hashlib.sha256).digest()
    signature_b64 = _b64_url_encode(signature)

    return f"{header_b64}.{payload_b64}.{signature_b64}"


def verify_jwt_token(token: str) -> Optional[Dict[str, Any]]:
    """Verify signed JWT token and return payload if valid and not expired."""
    try:
        parts = token.split('.')
        if len(parts) != 3:
            return None
        
        header_b64, payload_b64, signature_b64 = parts
        signature_input = f"{header_b64}.{payload_b64}".encode('utf-8')
        expected_sig = hmac.new(JWT_SECRET.encode('utf-8'), signature_input, hashlib.sha256).digest()
        
        sig_padding = '=' * (4 - len(signature_b64) % 4)
        actual_sig = base64.urlsafe_b64decode((signature_b64 + sig_padding).encode('utf-8'))
        
        if not hmac.compare_digest(expected_sig, actual_sig):
            return None
            
        payload_padding = '=' * (4 - len(payload_b64) % 4)
        payload_json = base64.urlsafe_b64decode((payload_b64 + payload_padding).encode('utf-8')).decode('utf-8')
        payload = json.loads(payload_json)
        
        if payload.get("exp", 0) < time.time():
            return None # Expired
            
        return payload
    except Exception:
        return None


# -------------------------------------------------------------------
# OTP Generator & Hashing
# -------------------------------------------------------------------
def generate_otp() -> str:
    """Generate a cryptographic 6-digit numeric OTP code."""
    otp_int = secrets.randbelow(900000) + 100000
    return str(otp_int)


def hash_otp(otp_code: str) -> str:
    """Hash OTP with SHA256."""
    return hashlib.sha256((otp_code + JWT_SECRET).encode('utf-8')).hexdigest()


def verify_otp_hash(otp_code: str, stored_hash: str) -> bool:
    """Verify input OTP code against stored hash."""
    return hmac.compare_digest(hash_otp(otp_code), stored_hash)


# -------------------------------------------------------------------
# Email Dispatcher Service (Gmail SMTP / SendGrid with Dev Fallback)
# -------------------------------------------------------------------
def send_otp_email(to_email: str, otp_code: str) -> Tuple[bool, Optional[str]]:
    """
    Dispatches OTP via real SMTP (e.g. Gmail SMTP) if credentials exist in .env.
    Returns (True, None) if sent via SMTP, or (False, reason) if using dev fallback.
    """
    smtp_host = os.getenv("SMTP_HOST")
    smtp_port = int(os.getenv("SMTP_PORT", "587"))
    smtp_user = os.getenv("SMTP_USER")
    smtp_password = os.getenv("SMTP_PASSWORD")
    from_email = os.getenv("SMTP_FROM_EMAIL", smtp_user or "no-reply@agroguard.org")

    subject = "🔑 AgroGuard Password Reset Verification Code (OTP)"
    text_content = (
        f"Hello Farmer,\n\n"
        f"Your one-time password (OTP) to reset your AgroGuard account password is:\n\n"
        f"  🔑 {otp_code}\n\n"
        f"This code will expire in 10 minutes. If you did not request a password reset, please ignore this email.\n\n"
        f"Best regards,\nAgroGuard ICAR Advisory Team"
    )

    print(f"\n=======================================================")
    print(f"[AgroGuard OTP Dispatcher] Target Email: {to_email}")
    print(f"[AgroGuard OTP Dispatcher] OTP Code: >>> {otp_code} <<<")
    print(f"=======================================================\n")

    if smtp_host and smtp_user and smtp_password and "your-email" not in smtp_user:
        try:
            msg = MIMEMultipart("alternative")
            msg["Subject"] = subject
            msg["From"] = from_email
            msg["To"] = to_email
            msg.attach(MIMEText(text_content, "plain"))

            with smtplib.SMTP(smtp_host, smtp_port, timeout=10) as server:
                server.starttls()
                server.login(smtp_user, smtp_password)
                server.sendmail(from_email, [to_email], msg.as_string())
            print(f"[AgroGuard Email] Successfully dispatched real OTP email via SMTP to {to_email}")
            return True, None
        except Exception as err:
            err_msg = f"SMTP Send Error: {err}"
            print(f"[AgroGuard Email Error] Could not send email via SMTP: {err_msg}")
            return False, err_msg
    
    # Dev mode fallback
    return False, "SMTP credentials not configured in .env"
