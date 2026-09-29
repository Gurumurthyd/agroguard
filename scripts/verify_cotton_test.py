import os
import sys
from pathlib import Path
from PIL import Image

PROJECT_ROOT = Path(__file__).parent.parent
sys.path.insert(0, str(PROJECT_ROOT.resolve()))

from backend.model_service import AgroGuardModelService
ms = AgroGuardModelService()
cdir = PROJECT_ROOT / "datasets" / "all_crops" / "cotton"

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
                annotated, dets, latency, meta = ms.predict(img, crop_filter="Cotton")
                if dets:
                    top = dets[0]
                    label = top["pest_label"]
                    conf = top["confidence"] * 100
                    print(f"Class: {folder:<22} -> Detected: {label:<28} ({conf:.1f}% conf, {latency:.1f}ms)")
                else:
                    print(f"Class: {folder:<22} -> No detections ({meta.get('image_type')})")

print("=" * 70)
