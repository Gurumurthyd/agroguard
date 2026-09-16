"""
AgroGuard - Real Pest Dataset Downloader
==========================================
Downloads real pest images from Roboflow Universe public datasets
and organizes them into the AgroGuard YOLO folder structure.

Requirements:
    pip install roboflow requests tqdm pillow

Usage:
    python scripts/download_real_datasets.py
    python scripts/download_real_datasets.py --key rf_YOUR_API_KEY

IMPORTANT: You need a free Roboflow account + API key.
Get yours at: https://app.roboflow.com/ -> Settings -> API Keys
"""

import os
import sys
import shutil
from pathlib import Path
from tqdm import tqdm

# ---------------------------------------------------------------------------
# CONFIG - Paste your Roboflow API key here
# Get it at: https://app.roboflow.com/ -> Settings -> Roboflow API
# ---------------------------------------------------------------------------
ROBOFLOW_API_KEY = "YOUR_API_KEY_HERE"   # <-- Replace this!

# Project root
PROJECT_ROOT = Path(__file__).parent.parent
DATASETS_DIR = PROJECT_ROOT / "datasets"

# ---------------------------------------------------------------------------
# Roboflow dataset mappings
# These are real public datasets matching AgroGuard's pest classes.
# Format: (workspace, project_name, version)
# ---------------------------------------------------------------------------
DATASETS = {
    # Cotton: pink_bollworm | cotton_aphid | whitefly
    "cotton": {
        "roboflow_workspace": "project-work-202024",
        "roboflow_project": "cotton-pests",
        "roboflow_version": 1,
        "target_dir": DATASETS_DIR / "cotton",
        "classes": ["pink_bollworm", "cotton_aphid", "whitefly"],
        "fallback_url": "https://universe.roboflow.com/project-work-202024/cotton-pests",
    },
    # Rice: brown_planthopper | rice_leaf_folder | stem_borer
    "rice": {
        "roboflow_workspace": "rice-pest",
        "roboflow_project": "rice-pest-detection",
        "roboflow_version": 3,
        "target_dir": DATASETS_DIR / "rice",
        "classes": ["brown_planthopper", "rice_leaf_folder", "stem_borer"],
        "fallback_url": "https://universe.roboflow.com/rice-pest/rice-pest-detection",
    },
    # Tomato: tomato_leaf_miner | early_blight_pest | fruit_borer
    "tomato": {
        "roboflow_workspace": "pest-detection-ciqhc",
        "roboflow_project": "pests-tomato-crop",
        "roboflow_version": 1,
        "target_dir": DATASETS_DIR / "tomato",
        "classes": ["tomato_leaf_miner", "early_blight_pest", "fruit_borer"],
        "fallback_url": "https://universe.roboflow.com/pest-detection-ciqhc/pests-tomato-crop",
    },
    # Maize: fall_armyworm | maize_stem_borer | corn_earworm
    "maize": {
        "roboflow_workspace": "maize-pest-detection",
        "roboflow_project": "maize-pest",
        "roboflow_version": 1,
        "target_dir": DATASETS_DIR / "maize",
        "classes": ["fall_armyworm", "maize_stem_borer", "corn_earworm"],
        "fallback_url": "https://universe.roboflow.com/maize-pest-detection/maize-pest",
    },
}


def print_manual_instructions():
    """Print instructions for manual download."""
    print("\n" + "="*60)
    print("MANUAL DOWNLOAD GUIDE (works without API key)")
    print("="*60)

    instructions = {
        "COTTON (pink_bollworm, cotton_aphid, whitefly)": [
            "https://universe.roboflow.com/project-work-202024/cotton-pests",
            "https://universe.roboflow.com/bugsagriculture/whitefly-detection",
        ],
        "RICE (brown_planthopper, rice_leaf_folder, stem_borer)": [
            "https://universe.roboflow.com/rice-pest/rice-pest-detection",
            "https://universe.roboflow.com/laktharu/rice-pests-ztbeq",
            "https://universe.roboflow.com/tip-j9zco/paddy-rice-pests",
        ],
        "TOMATO (tomato_leaf_miner, early_blight_pest, fruit_borer)": [
            "https://universe.roboflow.com/pest-detection-ciqhc/pests-tomato-crop",
            "https://universe.roboflow.com/absolute/tomato-pest-diseases",
        ],
        "MAIZE (fall_armyworm, maize_stem_borer, corn_earworm)": [
            "Search on https://universe.roboflow.com : 'fall armyworm maize'",
            "Search on https://universe.roboflow.com : 'maize stem borer corn earworm'",
        ],
    }

    for crop, urls in instructions.items():
        print(f"\n  {crop}")
        for i, url in enumerate(urls, 1):
            print(f"    Option {i}: {url}")

    print("\n  Steps for each dataset:")
    print("    1. Open the URL")
    print("    2. Click 'Download Dataset'")
    print("    3. Choose 'YOLOv8' format -> Download ZIP")
    print("    4. Extract ZIP")
    print("    5. Copy images to datasets/<crop>/train|valid|test/images/")
    print("    6. Copy labels  to datasets/<crop>/train|valid|test/labels/")
    print("    7. Delete the old 5427-byte placeholder files first!")
    print("="*60)


def download_from_roboflow(crop_name, config, fmt="yolov8"):
    """Download a dataset from Roboflow using the Python SDK."""
    try:
        from roboflow import Roboflow
    except ImportError:
        print("  Installing roboflow package...")
        os.system(f"{sys.executable} -m pip install roboflow -q")
        from roboflow import Roboflow

    print(f"\n  Downloading {crop_name.upper()} from Roboflow...")
    print(f"  Workspace : {config['roboflow_workspace']}")
    print(f"  Project   : {config['roboflow_project']}")
    print(f"  Version   : {config['roboflow_version']}")

    try:
        rf = Roboflow(api_key=ROBOFLOW_API_KEY)
        project = rf.workspace(config["roboflow_workspace"]).project(config["roboflow_project"])
        version = project.version(config["roboflow_version"])

        download_dir = DATASETS_DIR / f"_tmp_{crop_name}"
        download_dir.mkdir(parents=True, exist_ok=True)

        version.download(fmt, location=str(download_dir))
        print(f"  Downloaded to: {download_dir}")
        return download_dir

    except Exception as e:
        print(f"  ERROR: {e}")
        print(f"  Manual URL: {config['fallback_url']}")
        return None


def reorganize_dataset(crop_name, source_dir, target_dir, config):
    """Move downloaded images/labels into AgroGuard YOLO folder structure."""
    print(f"\n  Reorganizing {crop_name} dataset...")

    for split in ["train", "valid", "test"]:
        src_img_dir = source_dir / split / "images"
        src_lbl_dir = source_dir / split / "labels"
        dst_img_dir = target_dir / split / "images"
        dst_lbl_dir = target_dir / split / "labels"

        if not src_img_dir.exists():
            print(f"    Skipping split '{split}' - not found in download")
            continue

        dst_img_dir.mkdir(parents=True, exist_ok=True)
        dst_lbl_dir.mkdir(parents=True, exist_ok=True)

        # Clear placeholder files (all exactly 5427 bytes)
        old_imgs = list(dst_img_dir.glob("*.jpg")) + list(dst_img_dir.glob("*.png"))
        placeholder_removed = 0
        for f in old_imgs:
            if f.stat().st_size == 5427:
                f.unlink()
                placeholder_removed += 1
            else:
                f.unlink()  # Remove any existing file to replace cleanly
                placeholder_removed += 1

        if placeholder_removed:
            print(f"    Removed {placeholder_removed} old images from {split}/images/")

        old_lbls = list(dst_lbl_dir.glob("*.txt"))
        for f in old_lbls:
            f.unlink()
        if old_lbls:
            print(f"    Removed {len(old_lbls)} old labels from {split}/labels/")

        # Copy new real images
        new_imgs = list(src_img_dir.glob("*.jpg")) + list(src_img_dir.glob("*.png"))
        for img in tqdm(new_imgs, desc=f"    {split}/images"):
            shutil.copy2(img, dst_img_dir / img.name)

        # Copy new labels
        if src_lbl_dir.exists():
            new_lbls = list(src_lbl_dir.glob("*.txt"))
            for lbl in tqdm(new_lbls, desc=f"    {split}/labels"):
                shutil.copy2(lbl, dst_lbl_dir / lbl.name)

    print(f"  {crop_name} reorganization complete!")


def update_data_yaml(crop_name, target_dir, config):
    """Update data.yaml with correct path and class names."""
    yaml_path = target_dir / "data.yaml"
    path_str = str(target_dir).replace("\\", "/")
    names_str = "\n".join(f"- {c}" for c in config["classes"])
    content = f"""path: {path_str}
train: train/images
val: valid/images
test: test/images
nc: {len(config["classes"])}
names:
{names_str}
"""
    yaml_path.write_text(content, encoding="utf-8")
    print(f"  Updated data.yaml for {crop_name}")


def verify_dataset(crop_name, target_dir):
    """Count and verify downloaded images."""
    print(f"\n  Verifying {crop_name} dataset:")
    total = 0
    for split in ["train", "valid", "test"]:
        img_dir = target_dir / split / "images"
        if img_dir.exists():
            imgs = list(img_dir.glob("*.jpg")) + list(img_dir.glob("*.png"))
            print(f"    {split:>5}: {len(imgs):>4} images")
            total += len(imgs)
    print(f"    Total: {total} images")
    if total > 0:
        # Spot check file size
        sample = list((target_dir / "train" / "images").glob("*.jpg"))[:3]
        sizes = [f.stat().st_size for f in sample if f.exists()]
        if all(s == 5427 for s in sizes):
            print(f"  WARNING: Images still look like placeholders (5427 bytes)!")
        else:
            print(f"  Real images confirmed (avg size: {sum(sizes)//max(1,len(sizes))} bytes)")
    return total


def main():
    print("=" * 60)
    print("AgroGuard - Real Pest Dataset Downloader")
    print("Replacing blank placeholders with real pest photos")
    print("=" * 60)

    # Parse --key argument
    global ROBOFLOW_API_KEY
    if "--key" in sys.argv:
        idx = sys.argv.index("--key")
        if idx + 1 < len(sys.argv):
            ROBOFLOW_API_KEY = sys.argv[idx + 1]

    print_manual_instructions()

    if ROBOFLOW_API_KEY == "YOUR_API_KEY_HERE":
        print("\nNo API key set. Using manual guide only.")
        print("To auto-download: python scripts/download_real_datasets.py --key rf_YOUR_KEY")
        print("\nSteps to get your FREE API key:")
        print("  1. Go to https://app.roboflow.com/")
        print("  2. Sign up (free, no credit card)")
        print("  3. Settings -> Roboflow API -> copy Private Key")
        return

    results = {}
    for crop_name, config in DATASETS.items():
        print(f"\n{'='*50}")
        print(f"Processing: {crop_name.upper()}")
        print(f"{'='*50}")

        download_dir = download_from_roboflow(crop_name, config)
        if download_dir:
            reorganize_dataset(crop_name, download_dir, config["target_dir"], config)
            update_data_yaml(crop_name, config["target_dir"], config)
            total = verify_dataset(crop_name, config["target_dir"])
            results[crop_name] = total
            shutil.rmtree(download_dir, ignore_errors=True)
        else:
            results[crop_name] = 0

    print("\n" + "="*60)
    print("DOWNLOAD SUMMARY")
    print("="*60)
    for crop, count in results.items():
        status = "OK" if count > 0 else "FAILED"
        print(f"  [{status}] {crop.ljust(10)}: {count} total images")

    total_all = sum(results.values())
    print(f"\n  Total images downloaded: {total_all}")

    if total_all > 0:
        print("\nDone! Your datasets are ready for YOLO training.")
        print("Next: Open agroguard_colab_pipeline.ipynb in Google Colab")
    else:
        print("\nDownload failed. Please use the manual guide above.")


if __name__ == "__main__":
    main()
