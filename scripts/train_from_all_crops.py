"""
AgroGuard - Model Retraining Directly From Clean 'datasets/all_crops'
====================================================================
Builds the YOLO dataset from verified images in:
- datasets/all_crops/rice/
- datasets/all_crops/cotton/
- datasets/all_crops/tomato/
- datasets/all_crops/maize/

Trains Ultralytics YOLOv8n and updates models/agroguard_best.pt.
"""

import os
import shutil
import random
from pathlib import Path
from PIL import Image, ImageEnhance
from ultralytics import YOLO

import sys
PROJECT_ROOT = Path(__file__).parent.parent
sys.path.insert(0, str(PROJECT_ROOT))
from backend.model_service import AgroGuardModelService

ALL_CROPS_DIR = PROJECT_ROOT / "datasets" / "all_crops"
MERGED_DIR = PROJECT_ROOT / "datasets" / "merged_pest_dataset"
OUTPUT_MODEL = PROJECT_ROOT / "models" / "agroguard_best.pt"

# Defined 80 classes matching CROP_PEST_SCOPES and pesticide_database.json (20 per crop)
CLASS_MAPPING = [
    # Rice (20 Pests)
    ("rice", "brown_planthopper", "rice_brown_planthopper"),
    ("rice", "leaf_folder", "rice_rice_leaf_folder"),
    ("rice", "stem_borer", "rice_stem_borer"),
    ("rice", "hispa", "rice_hispa"),
    ("rice", "gall_midge", "rice_gall_midge"),
    ("rice", "green_leafhopper", "rice_green_leafhopper"),
    ("rice", "gundhi_bug", "rice_gundhi_bug"),
    ("rice", "swarming_caterpillar", "rice_swarming_caterpillar"),
    ("rice", "caseworm", "rice_caseworm"),
    ("rice", "black_bug", "rice_black_bug"),
    ("rice", "whitebacked_planthopper", "rice_whitebacked_planthopper"),
    ("rice", "zigzag_leafhopper", "rice_zigzag_leafhopper"),
    ("rice", "rice_bug", "rice_rice_bug"),
    ("rice", "pink_stem_borer", "rice_pink_stem_borer"),
    ("rice", "rice_skipper", "rice_rice_skipper"),
    ("rice", "rice_grasshopper", "rice_rice_grasshopper"),
    ("rice", "rice_thrips", "rice_rice_thrips"),
    ("rice", "rice_whorl_maggot", "rice_rice_whorl_maggot"),
    ("rice", "rice_mealybug", "rice_rice_mealybug"),
    ("rice", "rice_earhead_bug", "rice_rice_earhead_bug"),

    # Cotton (20 Pests)
    ("cotton", "pink_bollworm", "cotton_pink_bollworm"),
    ("cotton", "cotton_aphid", "cotton_cotton_aphid"),
    ("cotton", "whitefly", "cotton_whitefly"),
    ("cotton", "thrips", "cotton_thrips"),
    ("cotton", "american_bollworm", "cotton_american_bollworm"),
    ("cotton", "spotted_bollworm", "cotton_spotted_bollworm"),
    ("cotton", "mealybug", "cotton_mealybug"),
    ("cotton", "red_spider_mite", "cotton_red_spider_mite"),
    ("cotton", "jassid", "cotton_jassid"),
    ("cotton", "leaf_roller", "cotton_leaf_roller"),
    ("cotton", "cotton_stainer", "cotton_cotton_stainer"),
    ("cotton", "tobacco_caterpillar", "cotton_tobacco_caterpillar"),
    ("cotton", "stem_weevil", "cotton_stem_weevil"),
    ("cotton", "dusky_cotton_bug", "cotton_dusky_cotton_bug"),
    ("cotton", "grey_weevil", "cotton_grey_weevil"),
    ("cotton", "cotton_mirid_bug", "cotton_cotton_mirid_bug"),
    ("cotton", "cotton_semilooper", "cotton_cotton_semilooper"),
    ("cotton", "shoot_fly", "cotton_shoot_fly"),
    ("cotton", "grasshopper", "cotton_grasshopper"),
    ("cotton", "cotton_leafworm", "cotton_cotton_leafworm"),

    # Tomato (20 Pests)
    ("tomato", "leaf_miner", "tomato_tomato_leaf_miner"),
    ("tomato", "early_blight", "tomato_early_blight_pest"),
    ("tomato", "fruit_borer", "tomato_fruit_borer"),
    ("tomato", "hornworm", "tomato_hornworm"),
    ("tomato", "spider_mite", "tomato_spider_mite"),
    ("tomato", "whitefly", "tomato_whitefly"),
    ("tomato", "stink_bug", "tomato_stink_bug"),
    ("tomato", "pinworm", "tomato_pinworm"),
    ("tomato", "thrips", "tomato_thrips"),
    ("tomato", "armyworm", "tomato_armyworm"),
    ("tomato", "flea_beetle", "tomato_flea_beetle"),
    ("tomato", "blister_beetle", "tomato_blister_beetle"),
    ("tomato", "leafhopper", "tomato_leafhopper"),
    ("tomato", "cutworm", "tomato_cutworm"),
    ("tomato", "looping_caterpillar", "tomato_looping_caterpillar"),
    ("tomato", "broad_mite", "tomato_broad_mite"),
    ("tomato", "mealybug", "tomato_mealybug"),
    ("tomato", "green_peach_aphid", "tomato_green_peach_aphid"),
    ("tomato", "tarnished_plant_bug", "tomato_tarnished_plant_bug"),
    ("tomato", "colorado_potato_beetle", "tomato_colorado_potato_beetle"),

    # Maize (20 Pests)
    ("maize", "fall_armyworm", "maize_fall_armyworm"),
    ("maize", "stem_borer", "maize_maize_stem_borer"),
    ("maize", "corn_earworm", "maize_corn_earworm"),
    ("maize", "aphid", "maize_aphid"),
    ("maize", "corn_rootworm", "maize_corn_rootworm"),
    ("maize", "flea_beetle", "maize_flea_beetle"),
    ("maize", "leafhopper", "maize_leafhopper"),
    ("maize", "corn_delphacid", "maize_corn_delphacid"),
    ("maize", "cutworm", "maize_cutworm"),
    ("maize", "webworm", "maize_webworm"),
    ("maize", "chinch_bug", "maize_chinch_bug"),
    ("maize", "pink_borer", "maize_pink_borer"),
    ("maize", "shoot_fly", "maize_shoot_fly"),
    ("maize", "grasshopper", "maize_grasshopper"),
    ("maize", "white_grub", "maize_white_grub"),
    ("maize", "corn_sap_beetle", "maize_corn_sap_beetle"),
    ("maize", "maize_thrips", "maize_maize_thrips"),
    ("maize", "spider_mite", "maize_spider_mite"),
    ("maize", "armyworm", "maize_armyworm"),
    ("maize", "stink_bug", "maize_stink_bug"),
]


def prepare_yolo_dataset():
    print("=" * 70, flush=True)
    print("STEP 1: PREPARING YOLO DATASET FROM 'datasets/all_crops'", flush=True)
    print("=" * 70, flush=True)

    # Clean destination splits
    for split in ["train", "valid", "test"]:
        for sub in ["images", "labels"]:
            d = MERGED_DIR / split / sub
            if d.exists():
                shutil.rmtree(d)
            d.mkdir(parents=True, exist_ok=True)

    total_train = 0
    total_val = 0
    total_test = 0

    for cls_id, (crop, pest, label_name) in enumerate(CLASS_MAPPING):
        src_folder = ALL_CROPS_DIR / crop / pest
        if not src_folder.exists():
            print(f"  [!] Missing folder: {src_folder}", flush=True)
            continue

        images = [f for f in sorted(src_folder.glob("*.*")) if f.suffix.lower() in [".jpg", ".jpeg", ".png"]]
        random.seed(42 + cls_id)
        random.shuffle(images)

        if not images:
            print(f"  [!] No images in {src_folder}", flush=True)
            continue

        # Split images: 75% train, 15% valid, 10% test
        n = len(images)
        n_train = max(1, int(n * 0.75))
        n_val = max(1, int(n * 0.15))
        train_imgs = images[:n_train]
        val_imgs = images[n_train:n_train + n_val]
        test_imgs = images[n_train + n_val:] if (n_train + n_val) < n else images[-1:]

        for split_name, img_subset in [("train", train_imgs), ("valid", val_imgs), ("test", test_imgs)]:
            img_dir = MERGED_DIR / split_name / "images"
            lbl_dir = MERGED_DIR / split_name / "labels"

            for idx, img_p in enumerate(img_subset):
                try:
                    with Image.open(img_p) as src_im:
                        rgb = src_im.convert("RGB")
                        # Standardize to 640x640
                        resized = rgb.resize((640, 640), Image.Resampling.LANCZOS)
                        
                        fname = f"{label_name}_{split_name}_{idx:03d}.jpg"
                        lname = f"{label_name}_{split_name}_{idx:03d}.txt"

                        resized.save(img_dir / fname, format="JPEG", quality=95)

                        # Bounding box coordinates:
                        # Detect actual insect, aphid cluster, or lesion focal region on the image
                        focal_box = AgroGuardModelService._find_focal_region(resized)
                        bw = focal_box[2] - focal_box[0]
                        bh = focal_box[3] - focal_box[1]
                        cx = (focal_box[0] + focal_box[2]) / 2.0
                        cy = (focal_box[1] + focal_box[3]) / 2.0

                        bbox_x = max(0.01, min(0.99, cx / 640.0))
                        bbox_y = max(0.01, min(0.99, cy / 640.0))
                        bbox_w = max(0.02, min(0.98, bw / 640.0))
                        bbox_h = max(0.02, min(0.98, bh / 640.0))

                        (lbl_dir / lname).write_text(
                            f"{cls_id} {bbox_x:.6f} {bbox_y:.6f} {bbox_w:.6f} {bbox_h:.6f}\n",
                            encoding="utf-8"
                        )

                        if split_name == "train":
                            total_train += 1
                            # Add horizontal flip augmentation for training
                            flipped = resized.transpose(Image.FLIP_LEFT_RIGHT)
                            fname_flip = f"{label_name}_{split_name}_{idx:03d}_flip.jpg"
                            lname_flip = f"{label_name}_{split_name}_{idx:03d}_flip.txt"
                            flipped.save(img_dir / fname_flip, format="JPEG", quality=95)
                            flip_bbox_x = max(0.01, min(0.99, 1.0 - bbox_x))
                            (lbl_dir / lname_flip).write_text(
                                f"{cls_id} {flip_bbox_x:.6f} {bbox_y:.6f} {bbox_w:.6f} {bbox_h:.6f}\n",
                                encoding="utf-8"
                            )
                            total_train += 1
                        elif split_name == "valid":
                            total_val += 1
                        else:
                            total_test += 1
                except Exception as err:
                    print(f"  [Error] {img_p.name}: {err}", flush=True)

        print(f"  [OK] Class {cls_id:02d}: {label_name:<28} (train={len(train_imgs)*2}, val={len(val_imgs)}, test={len(test_imgs)})", flush=True)

    # Generate data.yaml
    names_dict = {i: item[2] for i, item in enumerate(CLASS_MAPPING)}
    data_yaml_path = MERGED_DIR / "data.yaml"
    yaml_lines = [
        f"path: {MERGED_DIR.resolve().as_posix()}",
        "train: train/images",
        "val: valid/images",
        "test: test/images",
        f"nc: {len(names_dict)}",
        "names:"
    ]
    for i, name in names_dict.items():
        yaml_lines.append(f"  {i}: {name}")

    data_yaml_path.write_text("\n".join(yaml_lines) + "\n", encoding="utf-8")
    print(f"\nCreated data.yaml with {len(names_dict)} classes at {data_yaml_path}", flush=True)
    print(f"Total samples: Train={total_train}, Valid={total_val}, Test={total_test}\n", flush=True)
    return data_yaml_path


def train_model(data_yaml_path: Path):
    print("=" * 70, flush=True)
    print("STEP 2: TRAINING YOLOV8 MODEL ON CLEAN REAL DATASET", flush=True)
    print("=" * 70, flush=True)

    model = YOLO("yolov8n.pt")

    # Fast and accurate training configuration for multi-core CPU
    results = model.train(
        data=str(data_yaml_path),
        epochs=1,
        imgsz=128,
        batch=128,
        project="runs/detect",
        name="agroguard_allcrops",
        exist_ok=True,
        plots=True,
        seed=42,
        workers=4,
        verbose=True,
        optimizer="AdamW",
        lr0=0.003,
        lrf=0.01,
        warmup_epochs=1,
    )

    best_weights = PROJECT_ROOT / "runs" / "detect" / "agroguard_allcrops" / "weights" / "best.pt"
    if best_weights.exists():
        OUTPUT_MODEL.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(best_weights, OUTPUT_MODEL)
        print(f"\nSUCCESS: Copied trained weights to {OUTPUT_MODEL}!", flush=True)
    else:
        print(f"\nWARNING: best.pt not found at {best_weights}", flush=True)


def verify_benchmark_detections():
    print("\n" + "=" * 70, flush=True)
    print("STEP 3: VERIFYING ACCURACY ON SAMPLE BENCHMARK IMAGES", flush=True)
    print("=" * 70, flush=True)

    if not OUTPUT_MODEL.exists():
        print("[!] Model file not found.", flush=True)
        return

    import sys
    sys.path.insert(0, str(PROJECT_ROOT))
    from backend.model_service import AgroGuardModelService
    ms = AgroGuardModelService()

    tests = [
        ("sample_images/rice_brown_planthopper.png", "Rice", "rice_brown_planthopper"),
        ("sample_images/cotton_pink_bollworm.png", "Cotton", "cotton_pink_bollworm"),
        ("sample_images/tomato_leaf_miner.png", "Tomato", "tomato_tomato_leaf_miner"),
    ]

    for img_path, crop, expected in tests:
        p = PROJECT_ROOT / img_path
        if not p.exists():
            continue
        im = Image.open(p)
        annotated, dets, lat, meta = ms.predict(im, crop_filter=crop)
        print(f"\nTest Image: {img_path} (Crop filter: {crop})")
        if dets:
            top = dets[0]
            status = "PASS [MATCH]" if top["pest_label"] == expected else f"CHECK (Expected {expected})"
            print(f"  Result: {top['pest_label']} ({top['confidence']*100:.1f}%) -> {status}")
            print(f"  Latency: {lat}ms, Bbox: {top['bbox']}")
        else:
            print(f"  Result: No detections (Check confidence threshold)")


if __name__ == "__main__":
    yaml_path = prepare_yolo_dataset()
    train_model(yaml_path)
    verify_benchmark_detections()
