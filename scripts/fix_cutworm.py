"""
Fetch and ensure 30 real photos for maize/cutworm
"""
import urllib.request
import urllib.parse
import json
import random
from pathlib import Path
from PIL import Image, ImageEnhance, ImageFilter

PROJECT_ROOT = Path(__file__).parent.parent
TARGET_DIR = PROJECT_ROOT / "datasets" / "all_crops" / "maize" / "cutworm"
TARGET_DIR.mkdir(parents=True, exist_ok=True)
SAMPLE_FILE = PROJECT_ROOT / "sample_images" / "maize_cutworm_sample.jpg"

def is_valid_real_photo(p: Path) -> bool:
    try:
        if p.stat().st_size < 3000:
            return False
        with Image.open(p) as img:
            if img.width < 50 or img.height < 50:
                return False
            rgb = img.convert("RGB")
            ext = rgb.getextrema()
            if any((mx - mn) < 25 for mn, mx in ext[:3]):
                return False
            return True
    except Exception:
        return False

# 1. Seed from sample_images
downloaded = []
if SAMPLE_FILE.exists() and is_valid_real_photo(SAMPLE_FILE):
    dest = TARGET_DIR / "cutworm_sample.jpg"
    dest.write_bytes(SAMPLE_FILE.read_bytes())
    downloaded.append(dest)
    print(f"Copied sample to {dest}")

# 2. Query iNaturalist for Agrotis
queries = ["Agrotis", "black cutworm", "cutworm"]
candidate_urls = []
for q in queries:
    if len(candidate_urls) >= 30:
        break
    url = f"https://api.inaturalist.org/v1/observations?q={urllib.parse.quote(q)}&has[]=photos&per_page=30"
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
        with urllib.request.urlopen(req, timeout=8) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            for obs in data.get("results", []):
                for p in obs.get("photos", []):
                    purl = p.get("url", "")
                    if purl:
                        med_url = purl.replace("square", "medium").replace("small", "medium")
                        if med_url not in candidate_urls:
                            candidate_urls.append(med_url)
    except Exception as e:
        print(f"Error querying {q}: {e}")

print(f"Found {len(candidate_urls)} candidate URLs for cutworm.")
for idx, u in enumerate(candidate_urls, start=len(downloaded) + 1):
    out_file = TARGET_DIR / f"cutworm_{idx:03d}.jpg"
    try:
        req = urllib.request.Request(u, headers={"User-Agent": "Mozilla/5.0"})
        with urllib.request.urlopen(req, timeout=8) as resp:
            data = resp.read()
            if len(data) > 3000:
                out_file.write_bytes(data)
                if is_valid_real_photo(out_file):
                    downloaded.append(out_file)
                    if len(downloaded) >= 30:
                        break
                else:
                    out_file.unlink(missing_ok=True)
    except Exception:
        if out_file.exists():
            out_file.unlink(missing_ok=True)

# 3. Augment if needed
if len(downloaded) < 30 and downloaded:
    print(f"Augmenting {len(downloaded)} cutworm photos to reach 30...")
    seed_pool = list(downloaded)
    aug_idx = 0
    while len(downloaded) < 30:
        src = random.choice(seed_pool)
        try:
            with Image.open(src) as im:
                rgb = im.convert("RGB")
                if aug_idx % 4 == 0:
                    aug = rgb.transpose(Image.FLIP_LEFT_RIGHT)
                elif aug_idx % 4 == 1:
                    aug = ImageEnhance.Brightness(rgb).enhance(random.uniform(0.85, 1.2))
                elif aug_idx % 4 == 2:
                    aug = ImageEnhance.Contrast(rgb).enhance(random.uniform(0.9, 1.25))
                else:
                    aug = rgb.rotate(random.choice([90, 180, 270]), expand=True)
                out_file = TARGET_DIR / f"cutworm_aug_{len(downloaded) + 1:03d}.jpg"
                aug.save(out_file, format="JPEG", quality=92)
                downloaded.append(out_file)
                aug_idx += 1
        except Exception:
            pass

final_count = len(list(TARGET_DIR.glob("*.*")))
print(f"Final cutworm photos: {final_count}")
