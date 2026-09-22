"""
MongoDB Database Service for AgroGuard (with JSON fallback)
"""

import os
import json
import time
from pathlib import Path
from typing import Dict, Any, List, Optional

try:
    from dotenv import load_dotenv
    load_dotenv(override=True)
except ImportError:
    pass


class AgroGuardDatabaseService:
    def __init__(self, mongo_uri: Optional[str] = None, db_name: Optional[str] = None):
        self.mongo_uri = mongo_uri or os.getenv("MONGO_URI", "mongodb://127.0.0.1:27017/")
        self.db_name = db_name or os.getenv("MONGO_DB_NAME", "agroguard_db")
        self.client = None
        self.db = None
        self.use_mongo = False
        
        self.json_file = Path("backend/farmers_db.json")
        self.json_file.parent.mkdir(parents=True, exist_ok=True)
        if not self.json_file.exists():
            self._write_json({"farmers": {}, "scans": [], "otps": {}, "rate_limits": {}})

        self._connect_mongo()

    def _connect_mongo(self):
        try:
            import pymongo
            self.client = pymongo.MongoClient(self.mongo_uri, serverSelectionTimeoutMS=5000)
            self.client.admin.command('ping')
            self.db = self.client[self.db_name]
            self.use_mongo = True
            for coll, idx in [("farmers", "email"), ("farmers", "phone"), ("otps", "email")]:
                try:
                    self.db[coll].create_index(idx)
                except Exception:
                    pass
            print(f"[MongoDB Atlas] Connected successfully to Database ({self.db_name})")
        except Exception as err:
            self.use_mongo = False
            print(f"[MongoDB Atlas] Connection info: {err}. Using persistent JSON storage at {self.json_file}")

    def _read_json(self) -> Dict[str, Any]:
        try:
            with open(self.json_file, "r", encoding="utf-8") as f:
                data = json.load(f)
                for k in ["farmers", "scans", "otps", "rate_limits"]:
                    data.setdefault(k, [] if k == "scans" else {})
                return data
        except Exception:
            return {"farmers": {}, "scans": [], "otps": {}, "rate_limits": {}}

    def _write_json(self, data: Dict[str, Any]):
        with open(self.json_file, "w", encoding="utf-8") as f:
            json.dump(data, f, indent=2)

    # -------------------------------------------------------------------
    # Farmer Profile CRUD
    # -------------------------------------------------------------------
    def save_farmer_profile(self, farmer: Dict[str, Any]) -> Dict[str, Any]:
        phone = farmer.get("phone", "").strip()
        email = farmer.get("email", "").strip().lower()
        farmer_id = farmer.get("id") or f"ICAR-IND-{int(time.time() * 1000) % 100000}"
        farmer.update({"id": farmer_id, "email": email, "updated_at": time.strftime("%Y-%m-%d %H:%M:%S")})
        query_key = {"email": email} if email else ({"phone": phone} if phone else {"id": farmer_id})

        if self.use_mongo and self.db is not None:
            try:
                doc = dict(farmer)
                doc.pop("_id", None)
                self.db.farmers.update_one(query_key, {"$set": doc}, upsert=True)
                return doc
            except Exception as e:
                print(f"Error saving to MongoDB: {e}")

        data = self._read_json()
        key = email or phone or farmer_id
        data["farmers"][key] = farmer
        self._write_json(data)
        return farmer

    def get_farmer_profile(self, identifier: str) -> Optional[Dict[str, Any]]:
        if not identifier:
            return None
        clean_id = identifier.strip().lower()
        raw_id = identifier.strip()

        if self.use_mongo and self.db is not None:
            try:
                farmer = self.db.farmers.find_one({"$or": [{"email": clean_id}, {"phone": raw_id}, {"id": raw_id}]}, {"_id": 0})
                if farmer:
                    return farmer
            except Exception as e:
                print(f"MongoDB query error: {e}")

        data = self._read_json()
        for key, farmer in data.get("farmers", {}).items():
            if (key == clean_id or farmer.get("email", "").strip().lower() == clean_id or
                farmer.get("phone", "").strip() == raw_id or farmer.get("id") == raw_id):
                return farmer
        return None

    def get_farmer_by_email(self, email: str) -> Optional[Dict[str, Any]]:
        return self.get_farmer_profile(email)

    def update_farmer_password(self, email: str, password_hash: str, salt: str) -> bool:
        email_clean = email.strip().lower()
        updates = {"password_hash": password_hash, "salt": salt, "updated_at": time.strftime("%Y-%m-%d %H:%M:%S")}
        if self.use_mongo and self.db is not None:
            try:
                res = self.db.farmers.update_one({"email": email_clean}, {"$set": updates})
                if res.modified_count > 0 or res.matched_count > 0:
                    return True
            except Exception as e:
                print(f"Error updating password in MongoDB: {e}")

        data = self._read_json()
        farmer = self.get_farmer_by_email(email_clean)
        if farmer:
            farmer.update(updates)
            data["farmers"][email_clean] = farmer
            self._write_json(data)
            return True
        return False

    # -------------------------------------------------------------------
    # OTP & Rate Limiting Storage
    # -------------------------------------------------------------------
    def check_rate_limit(self, email: str, limit: int = 3, window_seconds: int = 900) -> bool:
        email_clean = email.strip().lower()
        now = time.time()

        if self.use_mongo and self.db is not None:
            try:
                record = self.db.otps.find_one({"_id": f"rl_{email_clean}"})
                valid_ts = [ts for ts in (record.get("timestamps", []) if record else []) if now - ts < window_seconds]
                if len(valid_ts) >= limit:
                    return False
                valid_ts.append(now)
                self.db.otps.update_one({"_id": f"rl_{email_clean}"}, {"$set": {"timestamps": valid_ts}}, upsert=True)
                return True
            except Exception as e:
                print(f"Error checking rate limit in MongoDB: {e}")

        data = self._read_json()
        valid_ts = [ts for ts in data.setdefault("rate_limits", {}).get(email_clean, []) if now - ts < window_seconds]
        if len(valid_ts) >= limit:
            return False
        valid_ts.append(now)
        data["rate_limits"][email_clean] = valid_ts
        self._write_json(data)
        return True

    def save_otp(self, email: str, otp_hash: str, expires_in_seconds: int = 300):
        email_clean = email.strip().lower()
        doc = {
            "email": email_clean,
            "otp_hash": otp_hash,
            "expires_at": time.time() + expires_in_seconds,
            "verified": False,
            "attempts": 0,
            "created_at": time.strftime("%Y-%m-%d %H:%M:%S")
        }
        if self.use_mongo and self.db is not None:
            try:
                self.db.otps.update_one({"email": email_clean}, {"$set": doc}, upsert=True)
                return
            except Exception as e:
                print(f"MongoDB save OTP error: {e}")

        data = self._read_json()
        data.setdefault("otps", {})[email_clean] = doc
        self._write_json(data)

    def get_otp(self, email: str) -> Optional[Dict[str, Any]]:
        email_clean = email.strip().lower()
        if self.use_mongo and self.db is not None:
            try:
                otp_doc = self.db.otps.find_one({"email": email_clean}, {"_id": 0})
                if otp_doc:
                    return otp_doc
            except Exception as e:
                print(f"MongoDB get OTP error: {e}")

        return self._read_json().get("otps", {}).get(email_clean)

    def record_otp_attempt(self, email: str) -> int:
        email_clean = email.strip().lower()
        if self.use_mongo and self.db is not None:
            try:
                res = self.db.otps.find_one_and_update(
                    {"email": email_clean},
                    {"$inc": {"attempts": 1}},
                    return_document=True
                )
                if res:
                    return res.get("attempts", 1)
            except Exception as e:
                print(f"MongoDB record attempt error: {e}")

        data = self._read_json()
        otp_rec = data.get("otps", {}).get(email_clean)
        if otp_rec:
            otp_rec["attempts"] = otp_rec.get("attempts", 0) + 1
            self._write_json(data)
            return otp_rec["attempts"]
        return 1

    def mark_otp_verified(self, email: str, reset_window_seconds: int = 300):
        email_clean = email.strip().lower()
        updates = {
            "verified": True,
            "expires_at": time.time() + reset_window_seconds,
            "verified_at": time.strftime("%Y-%m-%d %H:%M:%S")
        }
        if self.use_mongo and self.db is not None:
            try:
                self.db.otps.update_one({"email": email_clean}, {"$set": updates})
                return
            except Exception:
                pass

        data = self._read_json()
        if email_clean in data.get("otps", {}):
            data["otps"][email_clean].update(updates)
            self._write_json(data)

    def delete_otp(self, email: str):
        email_clean = email.strip().lower()
        if self.use_mongo and self.db is not None:
            try:
                self.db.otps.delete_one({"email": email_clean})
                return
            except Exception:
                pass

        data = self._read_json()
        if email_clean in data.get("otps", {}):
            del data["otps"][email_clean]
            self._write_json(data)

    # -------------------------------------------------------------------
    # Scan History CRUD
    # -------------------------------------------------------------------
    def save_scan_log(self, scan_data: Dict[str, Any]) -> Dict[str, Any]:
        scan_data["scan_id"] = scan_data.get("scan_id") or f"SCAN-{int(time.time() * 1000) % 10000}"
        scan_data["timestamp"] = scan_data.get("timestamp") or time.strftime("%Y-%m-%d %H:%M:%S")

        if self.use_mongo and self.db is not None:
            try:
                doc = dict(scan_data)
                doc.pop("_id", None)
                self.db.scans.insert_one(doc)
                doc.pop("_id", None)
                return doc
            except Exception as e:
                print(f"Error saving scan to MongoDB: {e}")

        data = self._read_json()
        data.setdefault("scans", []).append(scan_data)
        self._write_json(data)
        return scan_data

    def get_farmer_scans(self, farmer_id: str) -> List[Dict[str, Any]]:
        raw_id = farmer_id.strip()
        if self.use_mongo and self.db is not None:
            try:
                return list(self.db.scans.find({
                    "$or": [{"farmer_id": raw_id}, {"farmer_id": raw_id.lower()}, {"farmer_id": raw_id.upper()}]
                }, {"_id": 0}).sort("timestamp", -1))
            except Exception as e:
                print(f"MongoDB query error: {e}")

        data = self._read_json()
        scans = [s for s in data.get("scans", []) if s.get("farmer_id") in [raw_id, raw_id.lower(), raw_id.upper()]]
        scans.sort(key=lambda s: s.get("timestamp", ""), reverse=True)
        return scans

    get_scan_history = get_farmer_scans
