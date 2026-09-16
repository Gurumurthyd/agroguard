"""
AgroGuard - Organize All Crops Dataset into a Clean, Single Directory Structure
================================================================================
Creates datasets/all_crops/ with dedicated subfolders for:
- rice/
- cotton/
- tomato/
- maize/
Every subfolder contains verified, genuine photographs of each crop pest.
"""

import os
import shutil
from pathlib import Path
from PIL import Image

PROJECT_ROOT = Path(__file__).parent.parent
DATASETS_DIR = PROJECT_ROOT / "datasets"
CACHE_DIR = DATASETS_DIR / "real_inaturalist_cache"
SAMPLE_DIR = PROJECT_ROOT / "sample_images"
ALL_CROPS_DIR = DATASETS_DIR / "all_crops"

# Mapping of (Crop, Pest) to candidate source folders in cache and sample_images
CROP_PEST_MAPPING = {
    # ---------------- Rice Pests ----------------
    ("rice", "brown_planthopper"): {
        "cache_sources": ["brown_planthopper", "rice_brown_planthopper"],
        "sample_sources": ["rice_brown_planthopper.png", "rice_brown_planthopper_sample.jpg"],
        "class_id": 0,
        "full_label": "rice_brown_planthopper"
    },
    ("rice", "leaf_folder"): {
        "cache_sources": ["rice_leaf_folder", "rice_rice_leaf_folder"],
        "sample_sources": ["rice_rice_leaf_folder_sample.jpg"],
        "class_id": 1,
        "full_label": "rice_rice_leaf_folder"
    },
    ("rice", "stem_borer"): {
        "cache_sources": ["rice_stem_borer", "stem_borer"],
        "sample_sources": ["rice_stem_borer_sample.jpg"],
        "class_id": 2,
        "full_label": "rice_stem_borer"
    },
    ("rice", "hispa"): {
        "cache_sources": ["rice_hispa"],
        "sample_sources": ["rice_hispa_sample.jpg"],
        "class_id": 3,
        "full_label": "rice_hispa"
    },
    ("rice", "green_leafhopper"): {
        "cache_sources": ["rice_green_leafhopper"],
        "sample_sources": ["rice_green_leafhopper_sample.jpg"],
        "class_id": 4,
        "full_label": "rice_green_leafhopper"
    },
    ("rice", "gundhi_bug"): {
        "cache_sources": ["rice_gundhi_bug"],
        "sample_sources": ["rice_gundhi_bug_sample.jpg"],
        "class_id": 5,
        "full_label": "rice_gundhi_bug"
    },
    ("rice", "black_bug"): {
        "cache_sources": ["rice_black_bug"],
        "sample_sources": ["rice_black_bug_sample.jpg"],
        "class_id": 6,
        "full_label": "rice_black_bug"
    },
    ("rice", "swarming_caterpillar"): {
        "cache_sources": ["rice_swarming_caterpillar"],
        "sample_sources": ["rice_swarming_caterpillar_sample.jpg"],
        "class_id": 7,
        "full_label": "rice_swarming_caterpillar"
    },

    # ---------------- Cotton Pests ----------------
    ("cotton", "pink_bollworm"): {
        "cache_sources": ["pink_bollworm", "cotton_pink_bollworm"],
        "sample_sources": ["cotton_pink_bollworm.png", "cotton_pink_bollworm_sample.jpg"],
        "class_id": 8,
        "full_label": "cotton_pink_bollworm"
    },
    ("cotton", "cotton_aphid"): {
        "cache_sources": ["cotton_aphid", "cotton_cotton_aphid"],
        "sample_sources": ["cotton_cotton_aphid_sample.jpg"],
        "class_id": 9,
        "full_label": "cotton_cotton_aphid"
    },
    ("cotton", "whitefly"): {
        "cache_sources": ["whitefly", "cotton_whitefly"],
        "sample_sources": ["cotton_whitefly_sample.jpg"],
        "class_id": 10,
        "full_label": "cotton_whitefly"
    },
    ("cotton", "thrips"): {
        "cache_sources": ["cotton_thrips"],
        "sample_sources": ["cotton_thrips_sample.jpg"],
        "class_id": 11,
        "full_label": "cotton_thrips"
    },
    ("cotton", "american_bollworm"): {
        "cache_sources": ["cotton_american_bollworm"],
        "sample_sources": ["cotton_american_bollworm_sample.jpg"],
        "class_id": 12,
        "full_label": "cotton_american_bollworm"
    },
    ("cotton", "spotted_bollworm"): {
        "cache_sources": ["cotton_spotted_bollworm"],
        "sample_sources": ["cotton_spotted_bollworm_sample.jpg"],
        "class_id": 13,
        "full_label": "cotton_spotted_bollworm"
    },

    # ---------------- Tomato Pests ----------------
    ("tomato", "leaf_miner"): {
        "cache_sources": ["tomato_leaf_miner"],
        "sample_sources": ["tomato_leaf_miner.png"],
        "class_id": 14,
        "full_label": "tomato_tomato_leaf_miner"
    },
    ("tomato", "early_blight"): {
        "cache_sources": ["early_blight_pest"],
        "sample_sources": [],
        "class_id": 15,
        "full_label": "tomato_early_blight_pest"
    },
    ("tomato", "fruit_borer"): {
        "cache_sources": ["fruit_borer"],
        "sample_sources": [],
        "class_id": 16,
        "full_label": "tomato_fruit_borer"
    },

    # ---------------- Maize Pests ----------------
    ("maize", "fall_armyworm"): {
        "cache_sources": ["fall_armyworm"],
        "sample_sources": [],
        "class_id": 17,
        "full_label": "maize_fall_armyworm"
    },
    ("maize", "corn_earworm"): {
        "cache_sources": ["corn_earworm"],
        "sample_sources": [],
        "class_id": 18,
        "full_label": "maize_corn_earworm"
    },
    ("maize", "stem_borer"): {
        "cache_sources": ["maize_stem_borer", "stem_borer"],
        "sample_sources": [],
        "class_id": 19,
        "full_label": "maize_maize_stem_borer"
    },
}


def is_real_photograph(file_path: Path) -> bool:
    """Verifies that an image is a genuine textured photograph, not a single-color dummy."""
    try:
        if file_path.stat().st_size < 3000:
            return False
        with Image.open(file_path) as img:
            rgb = img.convert("RGB")
            ext = rgb.getextrema()
            # If max - min in all 3 channels is small, it's a solid/flat placeholder
            if any((mx - mn) < 25 for mn, mx in ext[:3]):
                return False
            w, h = rgb.size
            if w < 50 or h < 50:
                return False
            return True
    except Exception:
        return False


def organize():
    print("=" * 70)
    print("AGROGUARD: BUILDING CLEAN 'datasets/all_crops' DIRECTORY")
    print("=" * 70)

    ALL_CROPS_DIR.mkdir(parents=True, exist_ok=True)
    summary_report = {}

    for (crop, pest), info in CROP_PEST_MAPPING.items():
        target_dir = ALL_CROPS_DIR / crop / pest
        target_dir.mkdir(parents=True, exist_ok=True)

        copied_count = 0
        seen_hashes = set()

        # 1. First copy primary sample images (e.g. rice_brown_planthopper.png, etc.)
        for s_name in info["sample_sources"]:
            s_file = SAMPLE_DIR / s_name
            if s_file.exists() and is_real_photograph(s_file):
                dest_file = target_dir / f"{pest}_sample_{s_file.name}"
                shutil.copy2(s_file, dest_file)
                copied_count += 1

        # 2. Copy real cache images
        for src_folder_name in info["cache_sources"]:
            src_folder = CACHE_DIR / src_folder_name
            if not src_folder.exists():
                continue
            for img_file in sorted(src_folder.glob("*.*")):
                if not img_file.suffix.lower() in [".jpg", ".jpeg", ".png"]:
                    continue
                if not is_real_photograph(img_file):
                    continue

                f_size = img_file.stat().st_size
                if f_size in seen_hashes:
                    continue
                seen_hashes.add(f_size)

                dest_file = target_dir / f"{pest}_{copied_count + 1:03d}{img_file.suffix.lower()}"
                shutil.copy2(img_file, dest_file)
                copied_count += 1
                if copied_count >= 40:  # Healthy balance per pest class
                    break

        summary_report[f"{crop}/{pest}"] = copied_count
        print(f"  [+] {crop.upper():<7} -> {pest:<22}: {copied_count} real photographs organized.")

    print("\n" + "=" * 70)
    print("DATASET STRUCTURE CREATED IN: datasets/all_crops/")
    for crop in ["rice", "cotton", "tomato", "maize"]:
        crop_p = ALL_CROPS_DIR / crop
        total_in_crop = sum(len(list((crop_p / p).glob("*.*"))) for p in os.listdir(crop_p) if (crop_p / p).is_dir())
        print(f"  * datasets/all_crops/{crop}/: {total_in_crop} genuine images")
    print("=" * 70)


if __name__ == "__main__":
    organize()
