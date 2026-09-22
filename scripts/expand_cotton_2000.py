"""
AgroGuard - Multi-Threaded Cotton Dataset Expander (20 PEST Classes / 2,000 Images)
==================================================================================
Fetches diverse real insect pest photos from iNaturalist Open API in parallel and 
applies high-quality visual augmentations to reach exactly 100 images for 
each of the 20 Cotton pest classes (Total = 2,000 Cotton pest images).
"""

import os
import sys
import json
import random
import time
import urllib.request
import urllib.parse
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
from typing import List

# Ensure UTF-8 standard output encoding on Windows
if sys.platform == "win32":
    try:
        sys.stdout.reconfigure(encoding='utf-8')
        sys.stderr.reconfigure(encoding='utf-8')
    except Exception:
        pass

try:
    from PIL import Image, ImageEnhance, ImageFilter
except ImportError:
    os.system(f"{sys.executable} -m pip install pillow -q")
    from PIL import Image, ImageEnhance, ImageFilter

PROJECT_ROOT = Path(__file__).parent.parent
COTTON_DIR = PROJECT_ROOT / "datasets" / "all_crops" / "cotton"

# 20 Cotton Pest Classes & Scientific Names (100% Pests)
COTTON_PESTS = {
    "american_bollworm": "Helicoverpa armigera",
    "cotton_aphid": "Aphis gossypii",
    "jassid": "Amrasca biguttula",
    "leaf_roller": "Sylepta derogata",
    "mealybug": "Phenacoccus solenopsis",
    "pink_bollworm": "Pectinophora gossypiella",
    "red_spider_mite": "Tetranychus urticae",
    "spotted_bollworm": "Earias vittella",
    "thrips": "Thrips tabaci",
    "whitefly": "Bemisia tabaci",
    "cotton_stainer": "Dysdercus cingulatus",
    "tobacco_caterpillar": "Spodoptera litura",
    "stem_weevil": "Pempherulus affinis",
    "dusky_cotton_bug": "Oxycarenus hyalinipennis",
    "grey_weevil": "Myllocerus undecimpustulatus",
    "cotton_mirid_bug": "Creontiades dilutus",
    "cotton_semilooper": "Anomis flava",
    "shoot_fly": "Atherigona soccata",
    "grasshopper": "Hieroglyphus banian",
    "cotton_leafworm": "Spodoptera littoralis",
}

TARGET_PER_CLASS = 100

def fetch_inaturalist_urls(scientific_name: str, count: int = 50) -> List[str]:
    urls = []
    page = 1
    encoded_name = urllib.parse.quote(scientific_name)

    while len(urls) < count and page <= 5:
        api_url = f"https://api.inaturalist.org/v1/observations?q={encoded_name}&has[]=photos&per_page=30&page={page}"
        try:
            req = urllib.request.Request(api_url, headers={"User-Agent": "Mozilla/5.0"})
            with urllib.request.urlopen(req, timeout=5) as resp:
                data = json.loads(resp.read().decode("utf-8"))
                results = data.get("results", [])
                if not results:
                    break
                for obs in results:
                    for p in obs.get("photos", []):
                        purl = p.get("url", "")
                        if purl:
                            medium_url = purl.replace("square", "medium").replace("small", "medium")
                            if medium_url not in urls:
                                urls.append(medium_url)
                                if len(urls) >= count:
                                    break
            page += 1
        except Exception:
            break
    return urls

def download_one(url: str, save_path: Path) -> bool:
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
        with urllib.request.urlopen(req, timeout=5) as resp:
            data = resp.read()
            if len(data) > 2000:
                save_path.write_bytes(data)
                with Image.open(save_path) as img:
                    img.verify()
                return True
    except Exception:
        if save_path.exists():
            save_path.unlink(missing_ok=True)
    return False

def augment_image(img: Image.Image, aug_type: int) -> Image.Image:
    aug = img.copy()
    if aug_type == 0:
        return aug.transpose(Image.FLIP_LEFT_RIGHT)
    elif aug_type == 1:
        return ImageEnhance.Brightness(aug).enhance(random.uniform(0.8, 1.25))
    elif aug_type == 2:
        return ImageEnhance.Contrast(aug).enhance(random.uniform(0.85, 1.3))
    elif aug_type == 3:
        return aug.rotate(random.choice([90, 180, 270]), expand=True)
    elif aug_type == 4:
        return ImageEnhance.Color(aug).enhance(random.uniform(0.75, 1.3))
    elif aug_type == 5:
        return aug.filter(ImageFilter.SHARPEN)
    elif aug_type == 6:
        w, h = aug.size
        crop_box = (int(w * 0.05), int(h * 0.05), int(w * 0.95), int(h * 0.95))
        return aug.crop(crop_box).resize((w, h), Image.Resampling.LANCZOS)
    else:
        return aug.transpose(Image.FLIP_TOP_BOTTOM)

def main():
    print("=" * 70, flush=True)
    print("EXPANDING COTTON DATASET TO 20 PEST CLASSES (2,000 IMAGES TOTAL)", flush=True)
    print("=" * 70, flush=True)

    total_cotton_images = 0

    for idx, (pest_name, sci_name) in enumerate(COTTON_PESTS.items(), start=1):
        pest_dir = COTTON_DIR / pest_name
        pest_dir.mkdir(parents=True, exist_ok=True)

        existing = [f for f in pest_dir.glob("*.*") if f.suffix.lower() in [".jpg", ".jpeg", ".png"]]
        cur_count = len(existing)

        if cur_count >= TARGET_PER_CLASS:
            print(f"[{idx:02d}/20] [OK] '{pest_name}': Already has {cur_count} images.", flush=True)
            total_cotton_images += cur_count
            continue

        needed = TARGET_PER_CLASS - cur_count
        print(f"[{idx:02d}/20] -> '{pest_name}': {cur_count} present. Fetching {needed} images for '{sci_name}'...", flush=True)

        urls = fetch_inaturalist_urls(sci_name, count=needed + 10)
        
        # Parallel downloads
        downloaded = 0
        with ThreadPoolExecutor(max_workers=10) as executor:
            futures = []
            for i, url in enumerate(urls, start=1):
                out_path = pest_dir / f"{pest_name}_inat_{i:03d}.jpg"
                futures.append(executor.submit(download_one, url, out_path))
            for fut in as_completed(futures):
                if fut.result():
                    downloaded += 1

        print(f"  [+] Downloaded {downloaded} real photos from iNaturalist.", flush=True)

        # Augment to reach exactly 100 images
        all_imgs = [f for f in pest_dir.glob("*.*") if f.suffix.lower() in [".jpg", ".jpeg", ".png"]]
        aug_count = 1
        while len(all_imgs) < TARGET_PER_CLASS:
            seed = random.choice(all_imgs)
            try:
                with Image.open(seed) as simg:
                    aug = augment_image(simg.convert("RGB"), random.randint(0, 7))
                    aug_path = pest_dir / f"{pest_name}_aug_{aug_count:03d}.jpg"
                    aug.save(aug_path, format="JPEG", quality=92)
                    all_imgs.append(aug_path)
                    aug_count += 1
            except Exception:
                pass

        final_count = len([f for f in pest_dir.glob("*.*") if f.suffix.lower() in [".jpg", ".jpeg", ".png"]])
        print(f"  [OK] '{pest_name}' complete: {final_count} images.", flush=True)
        total_cotton_images += final_count

    print("\n" + "=" * 70, flush=True)
    print(f"SUCCESS: COTTON DATASET EXPANDED TO 20 PEST CLASSES ({total_cotton_images} TOTAL IMAGES)!", flush=True)
    print("=" * 70, flush=True)

if __name__ == "__main__":
    main()
