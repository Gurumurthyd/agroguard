import requests
from pathlib import Path

tests = [
    ("sample_images/rice_brown_planthopper.png", "Rice", "rice_brown_planthopper"),
    ("sample_images/cotton_pink_bollworm.png", "Cotton", "cotton_pink_bollworm"),
    ("sample_images/tomato_leaf_miner.png", "Tomato", "tomato_tomato_leaf_miner"),
]

print("=" * 65)
print("TESTING LIVE FASTAPI /api/detect ENDPOINT")
print("=" * 65)

for path, crop, expected in tests:
    p = Path(path)
    if not p.exists():
        continue
    with open(p, "rb") as f:
        files = {"file": (p.name, f, "image/png")}
        data = {"crop_filter": crop, "conf_threshold": "0.45"}
        resp = requests.post("http://127.0.0.1:8000/api/detect", files=files, data=data)

    print(f"\nUpload: {path} [Target Crop: {crop}] -> HTTP {resp.status_code}")
    res = resp.json()
    if res.get("detections"):
        top = res["detections"][0]
        rec = top.get("recommendation", {})
        label = top["pest_label"]
        conf = top["confidence"]
        status = "PASS (MATCH)" if label == expected else f"CHECK (Expected {expected})"
        print(f"  Pest Detected:    {label} ({conf*100:.1f}%) -> {status}")
        print(f"  Pesticide:        {rec.get('pesticide_name')}")
        print(f"  Dosage:           {rec.get('dosage')}")
        print(f"  Organic Solution: {rec.get('organic_alternative', 'N/A')[:60]}...")
        print(f"  Annotated Image:  {res.get('annotated_image')[:35]}... (Base64 JPEG)")
    else:
        print("  [!] No detections returned.")

print("\n" + "=" * 65)
print("LIVE API VALIDATION COMPLETE")
print("=" * 65)
