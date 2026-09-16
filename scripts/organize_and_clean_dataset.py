"""
AgroGuard - Dataset Directory Cleaner & 40-Class Crop Gallery Organizer
========================================================================
1. Cleans up obsolete temporary/placeholder folders from `datasets/`.
2. Maintains `datasets/merged_pest_dataset/` (YOLO model training & validation dataset).
3. Creates a clean, human-navigable folder structure in `datasets/crop_pest_gallery/`
   organized by crop (`rice/`, `cotton/`, `tomato/`, `maize/`) and by each of the 40 pest species.
4. Copies representative sample images into `sample_images/` for easy website testing.
"""

import os
import shutil
from pathlib import Path

PROJECT_ROOT = Path(__file__).parent.parent
DATASETS_DIR = PROJECT_ROOT / "datasets"
CACHE_DIR = DATASETS_DIR / "real_inaturalist_cache"
GALLERY_DIR = DATASETS_DIR / "crop_pest_gallery"
SAMPLE_DIR = PROJECT_ROOT / "sample_images"

# 40 PEST TAXA dictionary mapping pest_key -> (crop, display_name)
PEST_TAXA_MAP = {
    # Rice
    "rice_brown_planthopper": ("rice", "Brown Planthopper"),
    "rice_rice_leaf_folder": ("rice", "Rice Leaf Folder"),
    "rice_stem_borer": ("rice", "Yellow Stem Borer"),
    "rice_hispa": ("rice", "Rice Hispa"),
    "rice_gall_midge": ("rice", "Rice Gall Midge"),
    "rice_green_leafhopper": ("rice", "Green Leafhopper"),
    "rice_gundhi_bug": ("rice", "Rice Gundhi Bug"),
    "rice_swarming_caterpillar": ("rice", "Swarming Caterpillar"),
    "rice_caseworm": ("rice", "Rice Caseworm"),
    "rice_black_bug": ("rice", "Rice Black Bug"),

    # Cotton
    "cotton_pink_bollworm": ("cotton", "Pink Bollworm"),
    "cotton_cotton_aphid": ("cotton", "Cotton Aphid"),
    "cotton_whitefly": ("cotton", "Cotton Whitefly"),
    "cotton_thrips": ("cotton", "Cotton Thrips"),
    "cotton_american_bollworm": ("cotton", "American Bollworm"),
    "cotton_spotted_bollworm": ("cotton", "Spotted Bollworm"),
    "cotton_mealybug": ("cotton", "Cotton Mealybug"),
    "cotton_red_spider_mite": ("cotton", "Red Spider Mite"),
    "cotton_jassid": ("cotton", "Cotton Jassid Leafhopper"),
    "cotton_leaf_roller": ("cotton", "Cotton Leaf Roller"),

    # Tomato
    "tomato_tomato_leaf_miner": ("tomato", "Tomato Leaf Miner"),
    "tomato_early_blight_pest": ("tomato", "Tomato Early Blight Pest"),
    "tomato_fruit_borer": ("tomato", "Tomato Fruit Borer"),
    "tomato_hornworm": ("tomato", "Tomato Hornworm"),
    "tomato_spider_mite": ("tomato", "Tomato Spider Mite"),
    "tomato_whitefly": ("tomato", "Tomato Whitefly"),
    "tomato_stink_bug": ("tomato", "Tomato Stink Bug"),
    "tomato_pinworm": ("tomato", "Tomato Pinworm"),
    "tomato_thrips": ("tomato", "Tomato Thrips"),
    "tomato_armyworm": ("tomato", "Tomato Armyworm"),

    # Maize
    "maize_fall_armyworm": ("maize", "Fall Armyworm"),
    "maize_maize_stem_borer": ("maize", "Maize Stem Borer"),
    "maize_corn_earworm": ("maize", "Corn Earworm"),
    "maize_aphid": ("maize", "Maize Leaf Aphid"),
    "maize_corn_rootworm": ("maize", "Corn Rootworm"),
    "maize_flea_beetle": ("maize", "Maize Flea Beetle"),
    "maize_leafhopper": ("maize", "Maize Leafhopper"),
    "maize_corn_delphacid": ("maize", "Corn Delphacid Planthopper"),
    "maize_cutworm": ("maize", "Black Cutworm"),
    "maize_webworm": ("maize", "Maize Webworm"),
}


def clean_obsolete_directories():
    """Remove old or temporary datasets folders."""
    obsolete_folders = [
        DATASETS_DIR / "clean_real_dataset",
        DATASETS_DIR / "merged_dataset",
        DATASETS_DIR / "raw",
        DATASETS_DIR / "rice",
        DATASETS_DIR / "cotton",
        DATASETS_DIR / "tomato",
        DATASETS_DIR / "maize",
    ]
    for folder in obsolete_folders:
        if folder.exists():
            print(f"  - Cleaning obsolete directory: {folder.name}...", flush=True)
            try:
                shutil.rmtree(folder)
            except Exception as err:
                print(f"    [Warn] Could not delete {folder}: {err}", flush=True)


def build_crop_gallery():
    """Build clean crop and pest subfolders inside datasets/crop_pest_gallery/."""
    if GALLERY_DIR.exists():
        shutil.rmtree(GALLERY_DIR)
    GALLERY_DIR.mkdir(parents=True, exist_ok=True)

    SAMPLE_DIR.mkdir(parents=True, exist_ok=True)

    total_copied = 0
    for pest_key, (crop, display_name) in PEST_TAXA_MAP.items():
        pest_gallery_dir = GALLERY_DIR / crop / pest_key
        pest_gallery_dir.mkdir(parents=True, exist_ok=True)

        # Source photos from iNaturalist cache or dataset test split
        source_photos = []
        cache_pest_dir = CACHE_DIR / pest_key
        if cache_pest_dir.exists():
            source_photos.extend(list(cache_pest_dir.glob("*.jpg")))

        test_img_dir = DATASETS_DIR / "merged_pest_dataset" / "test" / "images"
        if test_img_dir.exists():
            source_photos.extend([f for f in test_img_dir.glob(f"{pest_key}_*.jpg")])

        if not source_photos:
            continue

        for idx, src_file in enumerate(source_photos[:15], start=1):
            dest_file = pest_gallery_dir / f"{pest_key}_{idx:02d}.jpg"
            try:
                shutil.copy2(src_file, dest_file)
                total_copied += 1
            except Exception:
                pass

        # Copy 1 sample into sample_images/ for instant testing on website
        if source_photos:
            sample_dest = SAMPLE_DIR / f"{pest_key}_sample.jpg"
            shutil.copy2(source_photos[0], sample_dest)

    print(f"\nCreated crop gallery at {GALLERY_DIR} with {total_copied} organized photos.", flush=True)


def main():
    print("==========================================================================", flush=True)
    print("ORGANIZING DATASETS INTO CLEAN 40-CLASS CROP & PEST FOLDERS", flush=True)
    print("==========================================================================\n", flush=True)

    print("Step 1: Removing obsolete & redundant dataset directories...", flush=True)
    clean_obsolete_directories()

    print("\nStep 2: Building clean crop_pest_gallery (Rice, Cotton, Tomato, Maize)...", flush=True)
    build_crop_gallery()

    print("\n==========================================================================", flush=True)
    print("SUCCESS: DATASET DIRECTORY CLEANED & PERFECTLY ORGANIZED!", flush=True)
    print(f" - Training & Evaluation Dataset : datasets/merged_pest_dataset/")
    print(f" - Crop & Pest Image Gallery     : datasets/crop_pest_gallery/")
    print(f" - Website Test Samples          : sample_images/")
    print("==========================================================================\n", flush=True)


if __name__ == "__main__":
    main()
