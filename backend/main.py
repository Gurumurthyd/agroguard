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
PHONE_REGEX = re.compile(r"^\d{10}$")
NAME_REGEX = re.compile(r"^[a-zA-Z\s\.\-']{2,60}$")
LOCATION_REGEX = re.compile(r"^[a-zA-Z0-9\s\.\-',/]{2,100}$")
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
reports_dir = Path("reports") if Path("reports").exists() else Path("frontend/public/reports")
for path_name, path_obj in [("reports", reports_dir), ("sample_images", Path("sample_images"))]:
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
@app.post("/api/auth/register")
def signup_farmer(req: SignupRequest):
    name = req.name.strip()
    if len(name) < 2 or not NAME_REGEX.match(name):
        raise HTTPException(status_code=400, detail="Full name must contain letters only (at least 2 chars).")

    email = req.email.strip().lower()
    if not EMAIL_REGEX.match(email):
        raise HTTPException(status_code=400, detail="Invalid email address format.")

    raw_phone = req.phone.strip() if req.phone else ""
    phone_clean = re.sub(r"[\s\-\(\)\+]", "", raw_phone)
    if phone_clean.startswith("91") and len(phone_clean) == 12:
        phone_clean = phone_clean[2:]
    if phone_clean and not PHONE_REGEX.match(phone_clean):
        raise HTTPException(status_code=400, detail="Mobile phone number must be strictly 10 digits (e.g. 9876543210).")
    phone = phone_clean

    location = (req.location or "Telangana").strip()
    if not location:
        location = "Telangana"
    if len(location) < 2 or not LOCATION_REGEX.match(location):
        raise HTTPException(status_code=400, detail="Location / District must contain letters or digits (at least 2 chars).")

    if len(req.password.strip()) < 8:
        raise HTTPException(status_code=400, detail="Password must be at least 8 characters long.")

    existing = db_service.get_farmer_by_email(email)
    if existing and existing.get("password_hash"):
        raise HTTPException(status_code=400, detail="An account with this email already exists. Please log in.")

    if phone:
        existing_phone = db_service.get_farmer_profile(phone)
        if existing_phone and existing_phone.get("password_hash") and existing_phone.get("email", "").lower() != email:
            raise HTTPException(status_code=400, detail="An account with this mobile phone number already exists. Please log in or use another number.")

    pwd_hash, salt = hash_password(req.password)
    farmer_data = {
        "id": existing.get("id") if existing else f"ICAR-IND-{int(time.time() * 1000) % 100000}",
        "name": name,
        "email": email,
        "phone": phone,
        "location": location,
        "farmSize": str(req.farmSize or req.farm_size or "5").strip(),
        "crops": req.crops or ["Rice", "Cotton"],
        "password_hash": pwd_hash,
        "salt": salt,
        "created_at": time.strftime("%Y-%m-%d %H:%M:%S")
    }
    db_service.save_farmer_profile(farmer_data)
    token = create_jwt_token({"sub": farmer_data["id"], "email": email})
    farmer_payload = {k: farmer_data.get(k) for k in ["id", "name", "email", "phone", "location", "farmSize"]}
    return {
        "status": "success",
        "message": "Profile created successfully!",
        "token": token,
        "farmer": farmer_payload,
        "email": email
    }


@app.post("/api/auth/login")
def login_farmer_email(req: LoginRequest):
    identifier = req.email.strip()
    if not identifier or not req.password:
        raise HTTPException(status_code=401, detail="Incorrect email, phone, or password")

    farmer = db_service.get_farmer_profile(identifier)
    if not farmer:
        # Also attempt phone lookup with clean digits if user entered formatted phone
        clean_id = re.sub(r"[\s\-\(\)\+]", "", identifier)
        if clean_id.startswith("91") and len(clean_id) == 12:
            clean_id = clean_id[2:]
        if clean_id:
            farmer = db_service.get_farmer_profile(clean_id)

    if not farmer or not farmer.get("password_hash") or not farmer.get("salt"):
        raise HTTPException(status_code=401, detail="Incorrect email, phone, or password")

    if not verify_password(req.password, farmer["password_hash"], farmer["salt"]):
        raise HTTPException(status_code=401, detail="Incorrect email, phone, or password")

    farmer_payload = {k: farmer.get(k) for k in ["id", "name", "email", "phone", "location", "farmSize"]}
    token = create_jwt_token({"sub": farmer.get("id"), "email": farmer.get("email", identifier)})
    return {"status": "success", "token": token, "farmer": farmer_payload}



@app.post("/api/auth/forgot-password")
def request_forgot_password(req: ForgotPasswordRequest):
    email = req.email.strip().lower()
    if not EMAIL_REGEX.match(email):
        raise HTTPException(status_code=400, detail="Invalid email address format.")

    if not db_service.check_rate_limit(email, limit=5, window_seconds=900):
        raise HTTPException(status_code=429, detail="Too many reset attempts. Please wait 15 minutes before trying again.")

    farmer = db_service.get_farmer_by_email(email)
    if not farmer:
        raise HTTPException(status_code=404, detail="No registered account found with this email address. Please check your email or register.")

    otp_code = generate_otp()
    db_service.save_otp(email, hash_otp(otp_code), expires_in_seconds=300)
    sent_via_smtp, smtp_err = send_otp_email(email, otp_code)

    if not sent_via_smtp:
        print("\n" + "=" * 60)
        print(f"🔑 [AgroGuard Dev / Fallback] Password reset requested for: {email}")
        print(f"   Generated 6-Digit OTP Code: {otp_code}")
        if smtp_err and "SMTP credentials not configured" in smtp_err:
            print("   (SMTP not configured in .env. Using development OTP fallback.)")
            fallback_msg = f"Development mode OTP: {otp_code} (Configure SMTP in .env for inbox delivery)."
        else:
            print(f"   (SMTP delivery notice: {smtp_err})")
            fallback_msg = f"Email delivery notice ({smtp_err}). Your OTP is: {otp_code}"
        print("=" * 60 + "\n")

        return {
            "status": "success",
            "message": fallback_msg,
            "dev_otp": otp_code,
            "expires_in_seconds": 300
        }

    return {
        "status": "success",
        "message": f"A verification OTP has been sent directly to {email}. Please check your inbox (and spam folder).",
        "expires_in_seconds": 300
    }


@app.post("/api/auth/verify-otp")
def verify_forgot_password_otp(req: VerifyOTPRequest):
    email, otp_code = req.email.strip().lower(), req.otp.strip()
    if not otp_code or len(otp_code) != 6 or not otp_code.isdigit():
        raise HTTPException(status_code=400, detail="OTP code must be strictly 6 digits.")

    otp_rec = db_service.get_otp(email)
    if not otp_rec:
        raise HTTPException(status_code=400, detail="Invalid or expired OTP. Please request a new code.")

    if time.time() > otp_rec.get("expires_at", 0):
        db_service.delete_otp(email)
        raise HTTPException(status_code=400, detail="OTP has expired. Please request a new code.")

    attempts = db_service.record_otp_attempt(email)
    if attempts > 5:
        db_service.delete_otp(email)
        raise HTTPException(status_code=400, detail="Maximum verification attempts exceeded. Please request a new OTP.")

    if not verify_otp_hash(otp_code, otp_rec.get("otp_hash", "")):
        remaining = max(0, 5 - attempts)
        raise HTTPException(status_code=400, detail=f"Incorrect OTP code. {remaining} attempt(s) remaining.")

    db_service.mark_otp_verified(email, reset_window_seconds=300)
    return {"status": "success", "message": "OTP verified successfully. Please enter your new password."}


@app.post("/api/auth/reset-password")
def reset_password(req: ResetPasswordRequest):
    email, otp_code, new_pwd = req.email.strip().lower(), req.otp.strip(), req.new_password.strip()
    if len(new_pwd) < 8:
        raise HTTPException(status_code=400, detail="New password must be at least 8 characters long.")

    otp_rec = db_service.get_otp(email)
    if not otp_rec or not otp_rec.get("verified"):
        raise HTTPException(status_code=400, detail="OTP verification required. Please verify your OTP first.")

    if time.time() > otp_rec.get("expires_at", 0):
        db_service.delete_otp(email)
        raise HTTPException(status_code=400, detail="Password reset session expired. Please request a new OTP.")

    pwd_hash, salt = hash_password(new_pwd)
    if not db_service.update_farmer_password(email, pwd_hash, salt):
        raise HTTPException(status_code=500, detail="Failed to update password. Please try again.")

    # Invalidate OTP immediately so it cannot be reused
    db_service.delete_otp(email)
    return {"status": "success", "message": "Password updated successfully! Please log in with your new password."}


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

        annotated_img, detections, latency_ms, image_meta = model_service.predict(image=image, crop_filter=crop_filter, conf_threshold=conf_threshold)
        buf = io.BytesIO()
        annotated_img.save(buf, format="JPEG")
        
        return {
            "status": "success",
            "image_type": image_meta.get("image_type", "pest_detected" if detections else "healthy_leaf"),
            "result_title": image_meta.get("title", "Detection Complete"),
            "result_message": image_meta.get("message", ""),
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
        p = Path("frontend/public/reports/training_metrics.json")
    if not p.exists():
        raise HTTPException(status_code=503, detail="No measured metrics available.")
    return json.loads(p.read_text(encoding="utf-8"))


@app.get("/api/gallery")
def get_gallery():
    db_path = Path("backend/pesticide_database.json")
    pests = {}
    if db_path.exists():
        pests = json.loads(db_path.read_text(encoding="utf-8")).get("pests", {})
    
    items = []
    sample_dir = Path("sample_images")
    crop_counters = {"Rice": 0, "Cotton": 0, "Tomato": 0, "Maize": 0}
    
    for pest_key, meta in pests.items():
        crop = meta.get("crop", "Rice")
        crop_counters[crop] = crop_counters.get(crop, 0) + 1
        index = crop_counters[crop]
        
        raw_name = meta.get("pest_name", pest_key)
        clean_name = raw_name.split("(")[0].strip()
        scientific = ""
        if "(" in raw_name:
            scientific = raw_name.split("(")[1].replace(")", "").strip()
            
        img_path = sample_dir / f"{pest_key}_sample.jpg"
        if not img_path.exists():
            img_path = sample_dir / f"{pest_key}.png"
        if not img_path.exists():
            candidates = list(sample_dir.glob(f"*{pest_key}*.*"))
            if candidates:
                img_path = candidates[0]
                
        b64_url = ""
        if img_path.exists():
            try:
                b64 = base64.b64encode(img_path.read_bytes()).decode('utf-8')
                b64_url = f"data:image/jpeg;base64,{b64}"
            except Exception:
                pass
                
        items.append({
            "id": pest_key,
            "crop": crop,
            "class_index": index,
            "name": clean_name,
            "scientific_name": scientific,
            "url": b64_url,
            "treatment": meta.get("pesticide_name", ""),
            "organic": meta.get("organic_alternative", "")
        })
        
    return {"total_count": len(items), "items": items}


@app.get("/api/download-report")
def download_project_report():
    pdf_path = Path(__file__).parent.parent / "AgroGuard_Complete_10_Page_Project_Report.pdf"
    if not pdf_path.exists():
        pdf_path = Path(__file__).parent.parent / "AgroGuard_Complete_Project_Report.pdf"
    if not pdf_path.exists():
        raise HTTPException(status_code=404, detail="Project report PDF not found.")
    return FileResponse(
        path=str(pdf_path),
        filename="AgroGuard_Complete_10_Page_Project_Report.pdf",
        media_type="application/pdf"
    )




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
    return {"status": "success", "farmer": db_service.save_farmer_profile(req.model_dump())}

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
    return {"status": "success", "scan": db_service.save_scan_log(req.model_dump())}

@app.get("/api/farmer/scan-history/{farmer_id}")
def get_farmer_scan_history(farmer_id: str):
    return {"status": "success", "farmer_id": farmer_id, "scans": db_service.get_farmer_scans(farmer_id)}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("backend.main:app", host="127.0.0.1", port=8000, reload=True)
