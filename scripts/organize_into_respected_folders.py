"""
AgroGuard - Organize Images into Respected Crop & Pest Folders
==============================================================
Populates dedicated crop and pest folders:
- datasets/cotton/ (and datasets/cotton/<pest_name>/)
- datasets/rice/ (and datasets/rice/<pest_name>/)
- datasets/tomato/ (and datasets/tomato/<pest_name>/)
- datasets/maize/ (and datasets/maize/<pest_name>/)
"""

import os
import shutil
from pathlib import Path

PROJECT_ROOT = Path(__file__).parent.parent
DATASETS_DIR = PROJECT_ROOT / "datasets"
MERGED_DIR = DATASETS_DIR / "merged_pest_dataset"

CROPS = ["cotton", "rice", "tomato", "maize"]

PEST_CROP_MAP = {
    "pink_bollworm": "cotton",
    "cotton_aphid": "cotton",
    "whitefly": "cotton",
    "brown_planthopper": "rice",
    "rice_leaf_folder": "rice",
    "stem_borer": "rice",
    "tomato_leaf_miner": "tomato",
    "early_blight_pest": "tomato",
    "fruit_borer": "tomato",
    "fall_armyworm": "maize",
    "maize_stem_borer": "maize",
    "corn_earworm": "maize",
}


def main():
    print("==========================================================================", flush=True)
    print("ORGANIZING IMAGES INTO RESPECTED CROP & PEST FOLDERS", flush=True)
    print("==========================================================================\n", flush=True)

    # 1. Ensure root crop directories and split folders exist
    for crop in CROPS:
        crop_dir = DATASETS_DIR / crop
        for split in ["train", "valid", "test"]:
            (crop_dir / split / "images").mkdir(parents=True, exist_ok=True)
            (crop_dir / split / "labels").mkdir(parents=True, exist_ok=True)

    for pest, crop in PEST_CROP_MAP.items():
        pest_dir = DATASETS_DIR / crop / pest
        pest_dir.mkdir(parents=True, exist_ok=True)

    # 2. Copy images from merged_pest_dataset into respected crop folders
    copied_counts = {crop: 0 for crop in CROPS}

    for split in ["train", "valid", "test"]:
        img_dir = MERGED_DIR / split / "images"
        lbl_dir = MERGED_DIR / split / "labels"

        if img_dir.exists():
            for img_path in img_dir.glob("*.jpg"):
                name = img_path.name.lower()
                matched_crop = None
                matched_pest = None

                for crop in CROPS:
                    if name.startswith(f"{crop}_") or f"_{crop}_" in name:
                        matched_crop = crop
                        break

                if not matched_crop:
                    for pest, crop in PEST_CROP_MAP.items():
                        if pest in name:
                            matched_crop = crop
                            matched_pest = pest
                            break

                if matched_crop:
                    target_crop_img = DATASETS_DIR / matched_crop / split / "images" / img_path.name
                    shutil.copy2(img_path, target_crop_img)

                    # Copy label if exists
                    lbl_path = lbl_dir / f"{img_path.stem}.txt"
                    if lbl_path.exists():
                        target_crop_lbl = DATASETS_DIR / matched_crop / split / "labels" / lbl_path.name
                        shutil.copy2(lbl_path, target_crop_lbl)

                    # Copy to specific pest folder if matched
                    if matched_pest:
                        pest_folder = DATASETS_DIR / matched_crop / matched_pest
                        shutil.copy2(img_path, pest_folder / img_path.name)

                    copied_counts[matched_crop] += 1

    print("\n==========================================================================", flush=True)
    print("ORGANIZATION COMPLETE! IMAGE COUNTS IN RESPECTED FOLDERS:", flush=True)
    for crop, count in copied_counts.items():
        print(f"  - datasets/{crop}/: {count} images", flush=True)
    print("==========================================================================", flush=True)


if __name__ == "__main__":
    main()
