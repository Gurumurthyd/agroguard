"""
AgroGuard - FastAPI Application Server
"""

import io
import sys
import base64
import json
import re
import time
from pathlib import Path
from PIL import Image, ImageFile
ImageFile.LOAD_TRUNCATED_IMAGES = True

from fastapi import FastAPI, File, UploadFile, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse, StreamingResponse
from pydantic import BaseModel
from typing import Optional, List, Dict, Any

try:
    from dotenv import load_dotenv
    load_dotenv(override=True)
except ImportError:
    pass

sys.path.insert(0, str(Path(__file__).parent.parent))

from backend.model_service import AgroGuardModelService, ModelUnavailableError
from backend.chatbot_service import AgronomicChatbotService
from backend.db_service import AgroGuardDatabaseService
from backend.auth_service import (
    hash_password, verify_password, create_jwt_token,
    generate_otp, hash_otp, verify_otp_hash, send_otp_email
)

app = FastAPI(title="AgroGuard API & Web Platform", version="2.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

model_service = AgroGuardModelService()
chatbot_service = AgronomicChatbotService()
db_service = AgroGuardDatabaseService()

EMAIL_REGEX = re.compile(r"^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$")
PHONE_REGEX = re.compile(r"^\+?[0-9\s\-]{10,15}$")
NAME_REGEX = re.compile(r"^[a-zA-Z\s\.\-']{2,60}$")
OTP_REGEX = re.compile(r"^\d{6}$")

# -------------------------------------------------------------------
# Request Schemas
# -------------------------------------------------------------------
class ChatRequest(BaseModel):
    message: str
    recent_detection: Optional[Dict[str, Any]] = None

class SignupRequest(BaseModel):
    name: str
    email: str
    phone: Optional[str] = ""
    location: Optional[str] = "Telangana"
    farmSize: Optional[str] = "5"
    farm_size: Optional[Any] = None
    password: str
    crops: Optional[List[str]] = []

class LoginRequest(BaseModel):
    email: str
    password: str

class ForgotPasswordRequest(BaseModel):
    email: str

class VerifyOTPRequest(BaseModel):
    email: str
    otp: str

class ResetPasswordRequest(BaseModel):
    email: str
    otp: str
    new_password: str

class FarmerProfileRequest(BaseModel):
    id: Optional[str] = None
    name: str
    email: Optional[str] = ""
    phone: str
    location: str
    farmSize: str
    crops: Optional[List[str]] = []

class FarmerLoginRequest(BaseModel):
    phone: str

class ScanLogRequest(BaseModel):
    farmer_id: str
    crop: str
    pest_label: str
    confidence: float
    bbox: Optional[List[float]] = None
    recommendation: Optional[Dict[str, Any]] = None

# Static Mounts
for path_name, path_obj in [("reports", Path("reports")), ("sample_images", Path("sample_images"))]:
    if path_obj.exists():
        app.mount(f"/{path_name}", StaticFiles(directory=str(path_obj)), name=path_name)

dist_dir = Path("frontend/dist")
if dist_dir.exists():
    app.mount("/assets", StaticFiles(directory=str(dist_dir / "assets")), name="assets")

@app.get("/")
def serve_frontend_or_api():
    if dist_dir.exists() and (dist_dir / "index.html").exists():
        return FileResponse(dist_dir / "index.html")
    return {"status": "online", "system": "AgroGuard Smart Agriculture API", "supported_crops": ["Rice", "Cotton", "Tomato", "Maize"]}

# -------------------------------------------------------------------
# Auth Endpoints
# -------------------------------------------------------------------
@app.post("/api/auth/signup")
def signup_farmer(req: SignupRequest):
    name = req.name.strip()
    if len(name) < 2 or not NAME_REGEX.match(name):
        raise HTTPException(status_code=400, detail="Full name must contain letters only (at least 2 chars).")

    email = req.email.strip().lower()
    if not EMAIL_REGEX.match(email):
        raise HTTPException(status_code=400, detail="Invalid email address format.")

    phone = req.phone.strip() if req.phone else ""
    if phone and not PHONE_REGEX.match(phone):
        raise HTTPException(status_code=400, detail="Invalid mobile phone number.")

    if len(req.password.strip()) < 6:
        raise HTTPException(status_code=400, detail="Password must be at least 6 characters long.")

    existing = db_service.get_farmer_by_email(email)
    if existing and existing.get("password_hash"):
        raise HTTPException(status_code=400, detail="An account with this email already exists. Please log in.")

    pwd_hash, salt = hash_password(req.password)
    farmer_data = {
        "id": existing.get("id") if existing else f"ICAR-IND-{int(time.time() * 1000) % 100000}",
        "name": name,
        "email": email,
        "phone": phone,
        "location": req.location.strip() if req.location else "Telangana",
        "farmSize": str(req.farmSize or req.farm_size or "5").strip(),
        "crops": req.crops or ["Rice", "Cotton"],
        "password_hash": pwd_hash,
        "salt": salt,
        "created_at": time.strftime("%Y-%m-%d %H:%M:%S")
    }
    db_service.save_farmer_profile(farmer_data)
    return {"status": "success", "message": "Profile created — please log in to continue", "email": email}


@app.post("/api/auth/login")
def login_farmer_email(req: LoginRequest):
    email = req.email.strip().lower()
    if not email or not req.password:
        raise HTTPException(status_code=401, detail="Incorrect email or password")

    farmer = db_service.get_farmer_by_email(email)
    if not farmer or not farmer.get("password_hash") or not farmer.get("salt"):
        raise HTTPException(status_code=401, detail="Incorrect email or password")

    if not verify_password(req.password, farmer["password_hash"], farmer["salt"]):
        raise HTTPException(status_code=401, detail="Incorrect email or password")

    farmer_payload = {k: farmer.get(k) for k in ["id", "name", "email", "phone", "location", "farmSize"]}
    token = create_jwt_token({"sub": farmer.get("id"), "email": email})
    return {"status": "success", "token": token, "farmer": farmer_payload}


@app.post("/api/auth/forgot-password")
def request_forgot_password(req: ForgotPasswordRequest):
    email = req.email.strip().lower()
    if not EMAIL_REGEX.match(email):
        raise HTTPException(status_code=400, detail="Invalid email address format.")

    if not db_service.check_rate_limit(email, limit=15, window_seconds=900):
        raise HTTPException(status_code=429, detail="Too many reset attempts. Wait 15 minutes.")

    if not db_service.get_farmer_by_email(email):
        raise HTTPException(status_code=404, detail="No registered farmer profile found for this email address.")

    otp_code = generate_otp()
    db_service.save_otp(email, hash_otp(otp_code), expires_in_seconds=600)
    sent_via_smtp, _ = send_otp_email(email, otp_code)

    resp = {
        "status": "success",
        "message": f"Verification OTP sent to {email}.",
        "expires_in_seconds": 600,
        "sent_via_smtp": sent_via_smtp
    }
    if not sent_via_smtp:
        resp.update({"dev_otp": otp_code, "message": f"OTP generated for {email}! (Local Test Code: {otp_code})"})
    return resp


@app.post("/api/auth/verify-otp")
def verify_forgot_password_otp(req: VerifyOTPRequest):
    email, otp_code = req.email.strip().lower(), req.otp.strip()
    otp_rec = db_service.get_otp(email)
    if not otp_rec:
        raise HTTPException(status_code=400, detail="No active OTP found.")

    if time.time() > otp_rec.get("expires_at", 0):
        db_service.delete_otp(email)
        raise HTTPException(status_code=400, detail="OTP has expired.")

    if not verify_otp_hash(otp_code, otp_rec.get("otp_hash", "")):
        raise HTTPException(status_code=400, detail="Invalid OTP code.")

    db_service.mark_otp_verified(email)
    return {"status": "success", "message": "OTP verified successfully."}


@app.post("/api/auth/reset-password")
def reset_password(req: ResetPasswordRequest):
    email, otp_code, new_pwd = req.email.strip().lower(), req.otp.strip(), req.new_password.strip()
    if len(new_pwd) < 6:
        raise HTTPException(status_code=400, detail="New password must be at least 6 characters.")

    otp_rec = db_service.get_otp(email)
    if not otp_rec or not otp_rec.get("verified"):
        if not otp_rec or time.time() > otp_rec.get("expires_at", 0) or not verify_otp_hash(otp_code, otp_rec.get("otp_hash", "")):
            raise HTTPException(status_code=400, detail="OTP verification failed or expired.")

    pwd_hash, salt = hash_password(new_pwd)
    if not db_service.update_farmer_password(email, pwd_hash, salt):
        raise HTTPException(status_code=500, detail="Failed to update password.")

    db_service.delete_otp(email)
    return {"status": "success", "message": "Password updated successfully!"}


# -------------------------------------------------------------------
# Model Prediction, Analytics, Gallery & Chat
# -------------------------------------------------------------------
@app.post("/api/detect")
async def detect_pest(file: UploadFile = File(...), crop_filter: str = Form("All Crops"), conf_threshold: float = Form(0.45)):
    try:
        if file.content_type and not file.content_type.startswith("image/"):
            raise HTTPException(status_code=400, detail="Invalid file type.")
        contents = await file.read()
        if len(contents) > 10 * 1024 * 1024 or len(contents) == 0:
            raise HTTPException(status_code=400, detail="Invalid or oversized image file.")

        try:
            image = Image.open(io.BytesIO(contents)).convert("RGB")
        except Exception:
            raise HTTPException(status_code=400, detail="Corrupted image file.")

        annotated_img, detections, latency_ms = model_service.predict(image=image, crop_filter=crop_filter, conf_threshold=conf_threshold)
        buf = io.BytesIO()
        annotated_img.save(buf, format="JPEG")
        
        return {
            "status": "success",
            "annotated_image": f"data:image/jpeg;base64,{base64.b64encode(buf.getvalue()).decode('utf-8')}",
            "detections_count": len(detections),
            "detections": detections,
            "latency_ms": latency_ms,
            "crop_filter": crop_filter
        }
    except HTTPException:
        raise
    except ModelUnavailableError as e:
        raise HTTPException(status_code=503, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/model-status")
def get_model_status():
    return model_service.status()


@app.get("/api/analytics")
def get_analytics():
    p = Path("reports/training_metrics.json")
    if not p.exists():
        raise HTTPException(status_code=503, detail="No measured metrics available.")
    return json.loads(p.read_text(encoding="utf-8"))


@app.get("/api/gallery")
def get_gallery():
    items = []
    sample_dir = Path("sample_images")
    if sample_dir.exists():
        for path in sample_dir.glob("*.*"):
            crop = "Rice"
            if "cotton" in path.name: crop = "Cotton"
            elif "tomato" in path.name: crop = "Tomato"
            elif "maize" in path.name: crop = "Maize"
            try:
                b64 = base64.b64encode(path.read_bytes()).decode('utf-8')
                items.append({"name": path.name, "crop": crop, "url": f"data:image/jpeg;base64,{b64}"})
            except Exception:
                pass
    return {"total_count": len(items), "items": items}


@app.post("/api/chat")
def chat_with_agronomist(req: ChatRequest):
    return {"reply": chatbot_service.answer_query(user_message=req.message, recent_detection=req.recent_detection)}

@app.post("/api/chat/stream")
def chat_with_agronomist_stream(req: ChatRequest):
    return StreamingResponse(
        chatbot_service.stream_answer_query(user_message=req.message, recent_detection=req.recent_detection),
        media_type="text/event-stream"
    )


# -------------------------------------------------------------------
# MongoDB Farmer & Scan History Endpoints
# -------------------------------------------------------------------
@app.post("/api/farmer/profile")
def save_farmer_profile(req: FarmerProfileRequest):
    return {"status": "success", "farmer": db_service.save_farmer_profile(req.dict())}

@app.post("/api/farmer/login")
def login_farmer(req: FarmerLoginRequest):
    farmer = db_service.get_farmer_profile(req.phone)
    if not farmer:
        raise HTTPException(status_code=404, detail="No profile found.")
    return {"status": "success", "farmer": farmer}

@app.get("/api/farmer/profile/{phone}")
def get_farmer_profile(phone: str):
    farmer = db_service.get_farmer_profile(phone)
    if not farmer:
        raise HTTPException(status_code=404, detail="Farmer profile not found.")
    return {"status": "success", "farmer": farmer}

@app.post("/api/farmer/scan")
def save_scan_log(req: ScanLogRequest):
    return {"status": "success", "scan": db_service.save_scan_log(req.dict())}

@app.get("/api/farmer/scan-history/{farmer_id}")
def get_farmer_scan_history(farmer_id: str):
    return {"status": "success", "farmer_id": farmer_id, "scans": db_service.get_farmer_scans(farmer_id)}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("backend.main:app", host="127.0.0.1", port=8000, reload=True)
