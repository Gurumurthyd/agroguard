import os
from backend.model_service import AgroGuardModelService
from PIL import Image

ms = AgroGuardModelService()
cdir = r'd:\finalproject\agroguard\datasets\all_crops\cotton'

print("=" * 70)
print("VERIFYING LIVE DETECTION ACROSS ALL 10 COTTON PEST CLASSES")
print("=" * 70)

for folder in sorted(os.listdir(cdir)):
    fp = os.path.join(cdir, folder)
    if os.path.isdir(fp):
        imgs = [f for f in os.listdir(fp) if f.lower().endswith(('.jpg', '.jpeg', '.png'))]
        if imgs:
            sample_img = os.path.join(fp, imgs[0])
            with Image.open(sample_img) as img:
                annotated, dets, latency = ms.predict(img, crop_filter="Cotton")
                top = dets[0]
                label = top["pest_label"]
                conf = top["confidence"] * 100
                print(f"Class: {folder:<22} -> Detected: {label:<28} ({conf:.1f}% conf, {latency:.1f}ms)")

print("=" * 70)
