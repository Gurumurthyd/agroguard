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
# -------------------------------------------------------------------
# Email Dispatcher Service (Gmail SMTP / Standard SMTP)
# -------------------------------------------------------------------
def send_otp_email(to_email: str, otp_code: str) -> Tuple[bool, Optional[str]]:
    """
    Dispatches OTP via real SMTP (e.g. Gmail SMTP) using credentials in .env.
    Returns (True, None) if sent via SMTP, or (False, error_reason).
    """
    try:
        from dotenv import load_dotenv
        load_dotenv(override=True)
    except Exception:
        pass

    smtp_host = os.getenv("SMTP_HOST", "smtp.gmail.com")
    smtp_port = int(os.getenv("SMTP_PORT", "587"))
    smtp_user = os.getenv("SMTP_USER", "").strip()
    smtp_password = os.getenv("SMTP_PASSWORD", "").strip()
    from_email = os.getenv("SMTP_FROM_EMAIL", "").strip() or smtp_user or "no-reply@agroguard.org"

    subject = "AgroGuard - Password Reset OTP"
    text_content = (
        f"Your AgroGuard verification OTP is: {otp_code}\n\n"
        f"This OTP is valid for 5 minutes.\n"
        f"Please do not share this OTP with anyone."
    )
    html_content = (
        f"""<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>AgroGuard - Password Reset OTP</title>
</head>
<body style="font-family: Arial, sans-serif; background-color: #f8fafc; margin: 0; padding: 24px; color: #1e293b;">
  <div style="max-width: 520px; margin: 0 auto; background: #ffffff; border-radius: 16px; padding: 32px; border: 1px solid #e2e8f0; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);">
    <div style="display: flex; align-items: center; margin-bottom: 20px;">
      <h2 style="color: #15803d; margin: 0; font-size: 22px; font-weight: 800;">🌾 AgroGuard</h2>
    </div>
    <p style="color: #334155; font-size: 15px; line-height: 1.6; margin-bottom: 20px;">
      Your AgroGuard verification OTP is:
    </p>
    <div style="text-align: center; margin: 28px 0;">
      <span style="display: inline-block; font-size: 34px; font-weight: 900; letter-spacing: 8px; color: #15803d; background: #f0fdf4; padding: 14px 32px; border-radius: 12px; border: 1.5px solid #86efac; font-family: monospace;">
        {otp_code}
      </span>
    </div>
    <p style="color: #475569; font-size: 14px; margin-bottom: 6px;">
      ⏱️ This OTP is <strong>valid for 5 minutes</strong>.
    </p>
    <p style="color: #e11d48; font-size: 13px; font-weight: 600; margin-bottom: 24px;">
      ⚠️ Please do not share this OTP with anyone.
    </p>
    <div style="border-top: 1px solid #f1f5f9; padding-top: 16px; font-size: 12px; color: #94a3b8;">
      If you did not request a password reset, you can safely ignore this email.
    </div>
  </div>
</body>
</html>"""
    )

    if not smtp_user or not smtp_password or "your-email" in smtp_user:
        err_reason = "SMTP credentials not configured in .env (SMTP_USER and SMTP_PASSWORD required)."
        print(f"[AgroGuard Email Error] {err_reason}")
        return False, err_reason

    clean_password = smtp_password.replace(" ", "").strip()

    def _attempt_dispatch(port: int, use_ssl: bool) -> Tuple[bool, Optional[str]]:
        try:
            msg = MIMEMultipart("alternative")
            msg["Subject"] = subject
            msg["From"] = from_email
            msg["To"] = to_email
            msg.attach(MIMEText(text_content, "plain"))
            msg.attach(MIMEText(html_content, "html"))

            if use_ssl or port == 465:
                with smtplib.SMTP_SSL(smtp_host, port, timeout=15) as server:
                    server.login(smtp_user, clean_password)
                    server.sendmail(from_email, [to_email], msg.as_string())
            else:
                with smtplib.SMTP(smtp_host, port, timeout=15) as server:
                    server.ehlo()
                    server.starttls()
                    server.ehlo()
                    server.login(smtp_user, clean_password)
                    server.sendmail(from_email, [to_email], msg.as_string())

            print(f"[AgroGuard Email] Successfully delivered real OTP email to {to_email}")
            return True, None
        except smtplib.SMTPAuthenticationError as auth_err:
            return False, f"SMTP Authentication failed: Invalid username or App Password. ({auth_err})"
        except Exception as err:
            return False, f"SMTP Connection Error on port {port}: {err}"

    # Primary attempt
    is_ssl_primary = (smtp_port == 465)
    success, err_msg = _attempt_dispatch(smtp_port, is_ssl_primary)

    # If failed with a connection/disconnection issue and was port 587, try fallback to 465 SSL
    if not success and "Authentication failed" not in (err_msg or ""):
        fallback_port = 465 if smtp_port != 465 else 587
        print(f"[AgroGuard Email] Retrying email dispatch using fallback port {fallback_port}...")
        success, fallback_err = _attempt_dispatch(fallback_port, fallback_port == 465)
        if success:
            return True, None
        err_msg = fallback_err or err_msg

    if not success:
        print(f"[AgroGuard Email Error] {err_msg}")
    return success, err_msg
