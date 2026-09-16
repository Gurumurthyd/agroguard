"""
AgroGuard - Real Model Training on 100% Real Research Dataset
=============================================================
Trains Ultralytics YOLOv8 on the real iNaturalist dataset (16,000 samples)
and updates models/agroguard_best.pt for accurate pest predictions.
"""

import os
import shutil
from pathlib import Path
from ultralytics import YOLO

PROJECT_ROOT = Path(__file__).parent.parent
DATA_YAML = PROJECT_ROOT / "datasets" / "merged_pest_dataset" / "data.yaml"
OUTPUT_MODEL = PROJECT_ROOT / "models" / "agroguard_best.pt"


def main():
    print("==========================================================================", flush=True)
    print("STARTING ULTRALYTICS YOLOv8 TRAINING ON REAL RESEARCH DATASET", flush=True)
    print(f"Dataset YAML: {DATA_YAML}", flush=True)
    print("==========================================================================\n", flush=True)

    # Initialize YOLOv8 nano model
    model = YOLO("yolov8n.pt")

    # Train model
    results = model.train(
        data=str(DATA_YAML),
        epochs=10,
        imgsz=640,
        batch=16,
        project="runs/detect",
        name="agroguard_real",
        exist_ok=True,
        plots=True,
        seed=42,
        workers=2,
        verbose=True,
    )

    # Copy trained best weights to models/agroguard_best.pt
    best_weights = PROJECT_ROOT / "runs" / "detect" / "agroguard_real" / "weights" / "best.pt"
    if best_weights.exists():
        OUTPUT_MODEL.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(best_weights, OUTPUT_MODEL)
        print(f"\nSUCCESS: Copied trained weights to {OUTPUT_MODEL}!", flush=True)
    else:
        print(f"\nWARNING: best.pt not found at {best_weights}", flush=True)

    print("==========================================================================", flush=True)
    print("TRAINING FINISHED SUCCESSFULLY!", flush=True)
    print("==========================================================================", flush=True)


if __name__ == "__main__":
    main()
