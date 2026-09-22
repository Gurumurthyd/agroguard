"""
Unit test for complete Forgot Password / Reset Password OTP lifecycle
"""
import time
import pytest
from fastapi.exceptions import HTTPException

from backend.main import (
    request_forgot_password, verify_forgot_password_otp, reset_password,
    login_farmer_email, ForgotPasswordRequest, VerifyOTPRequest, ResetPasswordRequest, LoginRequest
)
from backend.db_service import AgroGuardDatabaseService
from backend.auth_service import hash_otp

def test_full_forgot_password_lifecycle():
    db = AgroGuardDatabaseService()
    test_email = "test.lifecycle.farmer@agrotest.org"
    original_pwd = "OriginalPassword123"
    new_pwd = "BrandNewSecurePassword2026!"

    # 1. Setup a test farmer
    from backend.auth_service import hash_password
    pwd_hash, salt = hash_password(original_pwd)
    farmer_data = {
        "id": "ICAR-IND-TEST-99",
        "name": "Test Lifecycle Farmer",
        "email": test_email,
        "phone": "9876501234",
        "location": "Telangana, India",
        "farmSize": "3",
        "crops": ["Rice"],
        "password_hash": pwd_hash,
        "salt": salt,
        "created_at": time.strftime("%Y-%m-%d %H:%M:%S")
    }
    db.save_farmer_profile(farmer_data)

    # 2. Test Forgot Password - Non-existent email returns 404
    with pytest.raises(HTTPException) as exc_info:
        request_forgot_password(ForgotPasswordRequest(email="nonexistent.user99@agrotest.org"))
    assert exc_info.value.status_code == 404
    assert "No registered account found" in exc_info.value.detail

    # 3. Test Forgot Password - Real email sends OTP and returns success
    from unittest.mock import patch
    with patch("backend.main.send_otp_email", return_value=(True, None)):
        res_real = request_forgot_password(ForgotPasswordRequest(email=test_email))
        assert res_real["status"] == "success"
        assert "OTP has been sent" in res_real["message"]
        assert "dev_otp" not in res_real
        assert "otp" not in res_real
        assert res_real["expires_in_seconds"] == 300

    # 4. Check OTP was stored securely in DB with 5-minute expiry
    otp_rec = db.get_otp(test_email)
    assert otp_rec is not None
    assert otp_rec["expires_at"] > time.time()
    assert otp_rec["expires_at"] <= time.time() + 301
    assert not otp_rec["verified"]

    # We use a known OTP for deterministic verification testing
    known_otp = "654321"
    db.save_otp(test_email, hash_otp(known_otp), expires_in_seconds=300)

    # 5. Test Verify OTP - Wrong code
    with pytest.raises(HTTPException) as exc_info:
        verify_forgot_password_otp(VerifyOTPRequest(email=test_email, otp="000000"))
    assert exc_info.value.status_code == 400
    assert "Incorrect OTP" in exc_info.value.detail or "attempt(s) remaining" in exc_info.value.detail

    # 6. Test Verify OTP - Correct code
    res_verify = verify_forgot_password_otp(VerifyOTPRequest(email=test_email, otp=known_otp))
    assert res_verify["status"] == "success"
    assert "OTP verified successfully" in res_verify["message"]

    # Check verified status in DB
    otp_rec_verified = db.get_otp(test_email)
    assert otp_rec_verified["verified"] is True

    # 7. Test Reset Password - Too short
    with pytest.raises(HTTPException) as exc_info:
        reset_password(ResetPasswordRequest(email=test_email, otp=known_otp, new_password="short"))
    assert exc_info.value.status_code == 400

    # 8. Test Reset Password - Successful reset
    res_reset = reset_password(ResetPasswordRequest(email=test_email, otp=known_otp, new_password=new_pwd))
    assert res_reset["status"] == "success"
    assert "Password updated successfully" in res_reset["message"]

    # 9. Verify OTP is destroyed (one-time use)
    assert db.get_otp(test_email) is None

    # 10. Attempting reset again with old OTP must fail
    with pytest.raises(HTTPException) as exc_info:
        reset_password(ResetPasswordRequest(email=test_email, otp=known_otp, new_password="AnotherPassword123"))
    assert exc_info.value.status_code == 400

    # 11. Test Login with Old Password (MUST FAIL)
    with pytest.raises(HTTPException):
        login_farmer_email(LoginRequest(email=test_email, password=original_pwd))

    # 12. Test Login with New Password (MUST SUCCEED)
    res_login = login_farmer_email(LoginRequest(email=test_email, password=new_pwd))
    assert res_login["status"] == "success"
    assert "token" in res_login
    assert res_login["farmer"]["email"] == test_email

    # Clean up test user
    if db.use_mongo and db.db is not None:
        db.db.farmers.delete_many({"email": test_email})
        db.db.otps.delete_many({"email": test_email})
    data = db._read_json()
    data.get("farmers", {}).pop(test_email, None)
    data.get("otps", {}).pop(test_email, None)
    db._write_json(data)
    print("ALL TESTS PASSED SUCCESSFULLY!")

if __name__ == "__main__":
    test_full_forgot_password_lifecycle()
