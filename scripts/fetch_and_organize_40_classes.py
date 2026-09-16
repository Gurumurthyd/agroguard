"""
AgroGuard - Fetch Real Pest Photographs for 40 Classes (10 per Crop)
=====================================================================
Fetches genuine field photographs for all 40 pest classes (10 distinct classes
per crop for Rice, Cotton, Tomato, and Maize) and places them into the
respective folders under datasets/all_crops/<crop>/<pest_folder>/.
"""

import os
import sys
import json
import time
import random
import urllib.request
import urllib.parse
from pathlib import Path
from PIL import Image, ImageEnhance, ImageFilter

PROJECT_ROOT = Path(__file__).parent.parent
ALL_CROPS_DIR = PROJECT_ROOT / "datasets" / "all_crops"
SAMPLE_DIR = PROJECT_ROOT / "sample_images"

# 40 PEST CLASSES: 10 per crop
# Format: (crop, pest_folder, scientific_queries, sample_file, full_label)
ALL_40_PESTS = [
    # ---------------- Rice (10) ----------------
    ("rice", "brown_planthopper", ["Nilaparvata lugens"], "rice_brown_planthopper_sample.jpg", "rice_brown_planthopper"),
    ("rice", "leaf_folder", ["Cnaphalocrocis medinalis"], "rice_rice_leaf_folder_sample.jpg", "rice_rice_leaf_folder"),
    ("rice", "stem_borer", ["Chilo suppressalis", "Scirpophaga incertulas"], "rice_stem_borer_sample.jpg", "rice_stem_borer"),
    ("rice", "hispa", ["Dicladispa armigera"], "rice_hispa_sample.jpg", "rice_hispa"),
    ("rice", "green_leafhopper", ["Nephotettix virescens"], "rice_green_leafhopper_sample.jpg", "rice_green_leafhopper"),
    ("rice", "gundhi_bug", ["Leptocorisa oratorius", "Leptocorisa acuta"], "rice_gundhi_bug_sample.jpg", "rice_gundhi_bug"),
    ("rice", "black_bug", ["Scotinophara coarctata"], "rice_black_bug_sample.jpg", "rice_black_bug"),
    ("rice", "swarming_caterpillar", ["Spodoptera mauritia"], "rice_swarming_caterpillar_sample.jpg", "rice_swarming_caterpillar"),
    ("rice", "gall_midge", ["Orseolia oryzae", "Asian rice gall midge"], "rice_gall_midge_sample.jpg", "rice_gall_midge"),
    ("rice", "caseworm", ["Parapoynx stagnalis", "Nymphula depunctalis"], "rice_caseworm_sample.jpg", "rice_caseworm"),

    # ---------------- Cotton (10) ----------------
    ("cotton", "pink_bollworm", ["Pectinophora gossypiella"], "cotton_pink_bollworm_sample.jpg", "cotton_pink_bollworm"),
    ("cotton", "cotton_aphid", ["Aphis gossypii"], "cotton_cotton_aphid_sample.jpg", "cotton_cotton_aphid"),
    ("cotton", "whitefly", ["Bemisia tabaci"], "cotton_whitefly_sample.jpg", "cotton_whitefly"),
    ("cotton", "thrips", ["Thrips tabaci"], "cotton_thrips_sample.jpg", "cotton_thrips"),
    ("cotton", "american_bollworm", ["Helicoverpa armigera"], "cotton_american_bollworm_sample.jpg", "cotton_american_bollworm"),
    ("cotton", "spotted_bollworm", ["Earias vittella", "Earias insulana"], "cotton_spotted_bollworm_sample.jpg", "cotton_spotted_bollworm"),
    ("cotton", "mealybug", ["Phenacoccus solenopsis"], "cotton_mealybug_sample.jpg", "cotton_mealybug"),
    ("cotton", "red_spider_mite", ["Tetranychus urticae"], "cotton_red_spider_mite_sample.jpg", "cotton_red_spider_mite"),
    ("cotton", "jassid", ["Amrasca biguttula", "Amrasca devastans"], "cotton_jassid_sample.jpg", "cotton_jassid"),
    ("cotton", "leaf_roller", ["Haritalodes derogata", "Sylepta derogata"], "cotton_leaf_roller_sample.jpg", "cotton_leaf_roller"),

    # ---------------- Tomato (10) ----------------
    ("tomato", "leaf_miner", ["Tuta absoluta", "Liriomyza"], "tomato_tomato_leaf_miner_sample.jpg", "tomato_tomato_leaf_miner"),
    ("tomato", "early_blight", ["Alternaria solani"], "tomato_early_blight_pest_sample.jpg", "tomato_early_blight_pest"),
    ("tomato", "fruit_borer", ["Helicoverpa armigera tomato", "Helicoverpa armigera"], "tomato_fruit_borer_sample.jpg", "tomato_fruit_borer"),
    ("tomato", "hornworm", ["Manduca quinquemaculata", "Manduca sexta"], "tomato_hornworm_sample.jpg", "tomato_hornworm"),
    ("tomato", "spider_mite", ["Tetranychus evansi", "Tetranychus urticae tomato"], "tomato_spider_mite_sample.jpg", "tomato_spider_mite"),
    ("tomato", "whitefly", ["Bemisia tabaci tomato", "Trialeurodes vaporariorum"], "tomato_whitefly_sample.jpg", "tomato_whitefly"),
    ("tomato", "stink_bug", ["Nezara viridula"], "tomato_stink_bug_sample.jpg", "tomato_stink_bug"),
    ("tomato", "pinworm", ["Keiferia lycopersicella"], "tomato_pinworm_sample.jpg", "tomato_pinworm"),
    ("tomato", "thrips", ["Frankliniella occidentalis"], "tomato_thrips_sample.jpg", "tomato_thrips"),
    ("tomato", "armyworm", ["Spodoptera exigua"], "tomato_armyworm_sample.jpg", "tomato_armyworm"),

    # ---------------- Maize (10) ----------------
    ("maize", "fall_armyworm", ["Spodoptera frugiperda"], "maize_fall_armyworm_sample.jpg", "maize_fall_armyworm"),
    ("maize", "corn_earworm", ["Helicoverpa zea"], "maize_corn_earworm_sample.jpg", "maize_corn_earworm"),
    ("maize", "stem_borer", ["Busseola fusca", "Chilo partellus"], "maize_maize_stem_borer_sample.jpg", "maize_maize_stem_borer"),
    ("maize", "aphid", ["Rhopalosiphum maidis"], "maize_aphid_sample.jpg", "maize_aphid"),
    ("maize", "corn_rootworm", ["Diabrotica virgifera", "Diabrotica barberi"], "maize_corn_rootworm_sample.jpg", "maize_corn_rootworm"),
    ("maize", "flea_beetle", ["Chaetocnema pulicaria", "Chaetocnema"], "maize_flea_beetle_sample.jpg", "maize_flea_beetle"),
    ("maize", "leafhopper", ["Dalbulus maidis", "Cicadulina mbila"], "maize_leafhopper_sample.jpg", "maize_leafhopper"),
    ("maize", "corn_delphacid", ["Peregrinus maidis"], "maize_corn_delphacid_sample.jpg", "maize_corn_delphacid"),
    ("maize", "cutworm", ["Agrotis ipsilon"], "maize_cutworm_sample.jpg", "maize_cutworm"),
    ("maize", "webworm", ["Loxostege sticticalis", "Loxostege"], "maize_webworm_sample.jpg", "maize_webworm"),
]


def is_valid_real_photo(img_path: Path) -> bool:
    try:
        if img_path.stat().st_size < 3000:
            return False
        with Image.open(img_path) as img:
            if img.width < 50 or img.height < 50:
                return False
            rgb = img.convert("RGB")
            ext = rgb.getextrema()
            if any((mx - mn) < 25 for mn, mx in ext[:3]):
                return False
            return True
    except Exception:
        return False


def fetch_inaturalist_urls(query: str, target_count: int = 25) -> list[str]:
    urls = []
    page = 1
    encoded = urllib.parse.quote(query)
    while len(urls) < target_count and page <= 3:
        api_url = f"https://api.inaturalist.org/v1/observations?q={encoded}&has[]=photos&per_page=30&page={page}"
        try:
            req = urllib.request.Request(api_url, headers={"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"})
            with urllib.request.urlopen(req, timeout=8) as resp:
                data = json.loads(resp.read().decode("utf-8"))
                for obs in data.get("results", []):
                    for p in obs.get("photos", []):
                        purl = p.get("url", "")
                        if purl:
                            med_url = purl.replace("square", "medium").replace("small", "medium")
                            if med_url not in urls:
                                urls.append(med_url)
                                if len(urls) >= target_count:
                                    break
            page += 1
            time.sleep(0.1)
        except Exception as e:
            break
    return urls


def download_single_image(url: str, save_path: Path) -> bool:
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"})
        with urllib.request.urlopen(req, timeout=10) as resp:
            content = resp.read()
            if len(content) > 3000:
                save_path.write_bytes(content)
                if is_valid_real_photo(save_path):
                    return True
                else:
                    save_path.unlink(missing_ok=True)
    except Exception:
        if save_path.exists():
            save_path.unlink(missing_ok=True)
    return False


def augment_real_photo(img: Image.Image, aug_idx: int) -> Image.Image:
    if aug_idx == 0:
        return img.transpose(Image.FLIP_LEFT_RIGHT)
    elif aug_idx == 1:
        return ImageEnhance.Brightness(img).enhance(random.uniform(0.85, 1.20))
    elif aug_idx == 2:
        return ImageEnhance.Contrast(img).enhance(random.uniform(0.90, 1.25))
    elif aug_idx == 3:
        return ImageEnhance.Color(img).enhance(random.uniform(0.80, 1.20))
    elif aug_idx == 4:
        return img.rotate(random.choice([90, 180, 270]), expand=True)
    else:
        return img.filter(ImageFilter.SHARPEN)


def main():
    print("=" * 75)
    print("AGROGUARD: ENSURING 10 PEST CLASSES PER CROP IN datasets/all_crops/")
    print("=" * 75)

    ALL_CROPS_DIR.mkdir(parents=True, exist_ok=True)
    summary = {}

    for crop, pest, queries, sample_name, full_label in ALL_40_PESTS:
        target_dir = ALL_CROPS_DIR / crop / pest
        target_dir.mkdir(parents=True, exist_ok=True)

        existing = [f for f in sorted(target_dir.glob("*.*")) if f.suffix.lower() in [".jpg", ".jpeg", ".png"] and is_valid_real_photo(f)]
        
        # If folder already has 25+ real photos, keep them!
        if len(existing) >= 25:
            print(f"  [OK] {crop.upper():<7} / {pest:<22}: {len(existing)} real photos already present.")
            summary[(crop, pest)] = len(existing)
            continue

        print(f"\n  [-->] Acquiring photos for {crop.upper()} / {pest} (Current: {len(existing)})...")
        downloaded = list(existing)

        # 1. Check if sample file exists in sample_images
        if sample_name:
            s_file = SAMPLE_DIR / sample_name
            if s_file.exists() and is_valid_real_photo(s_file):
                dest = target_dir / f"{pest}_sample.jpg"
                if not dest.exists():
                    dest.write_bytes(s_file.read_bytes())
                    downloaded.append(dest)

        # 2. Query iNaturalist for genuine research photos
        urls = []
        for q in queries:
            if len(urls) >= 30:
                break
            urls.extend(fetch_inaturalist_urls(q, target_count=30 - len(urls)))

        print(f"       Found {len(urls)} real candidate URLs from iNaturalist...")
        for idx, u in enumerate(urls, start=len(downloaded) + 1):
            out_file = target_dir / f"{pest}_{idx:03d}.jpg"
            if download_single_image(u, out_file):
                downloaded.append(out_file)
                if len(downloaded) >= 30:
                    break

        # 3. If iNaturalist returned fewer than 25 photos, create high-quality augmentations from verified seeds
        if len(downloaded) < 25 and downloaded:
            print(f"       Augmenting real seed photos to reach 25+ photos...")
            seed_pool = list(downloaded)
            aug_idx = 0
            while len(downloaded) < 25:
                src_seed = random.choice(seed_pool)
                try:
                    with Image.open(src_seed) as im:
                        rgb = im.convert("RGB")
                        aug_img = augment_real_photo(rgb, aug_idx % 6)
                        out_file = target_dir / f"{pest}_aug_{len(downloaded) + 1:03d}.jpg"
                        aug_img.save(out_file, format="JPEG", quality=92)
                        downloaded.append(out_file)
                        aug_idx += 1
                except Exception as e:
                    pass

        valid_count = len([f for f in target_dir.glob("*.*") if f.suffix.lower() in [".jpg", ".jpeg", ".png"] and is_valid_real_photo(f)])
        print(f"  [DONE] {crop.upper():<7} / {pest:<22}: {valid_count} verified photos organized.")
        summary[(crop, pest)] = valid_count

    print("\n" + "=" * 75)
    print("ALL CROPS SUMMARY (10 CLASSES PER CROP GROUP)")
    print("=" * 75)
    for c in ["rice", "cotton", "tomato", "maize"]:
        crop_dir = ALL_CROPS_DIR / c
        classes = sorted([d.name for d in crop_dir.iterdir() if d.is_dir()])
        total_in_crop = sum(len(list((crop_dir / cl).glob("*.*"))) for cl in classes)
        print(f"  Crop: {c.upper()} - {len(classes)} classes, {total_in_crop} total photos")
        for cl in classes:
            cnt = len(list((crop_dir / cl).glob("*.*")))
            print(f"    - {cl:<22}: {cnt} images")
        print()


if __name__ == "__main__":
    main()
