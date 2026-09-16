"""
AgroGuard - Phase 2: Baseline Model Training Module
===================================================
This module:
1. Loads the lightweight YOLOv8 Nano model (`yolov8n.pt`).
2. Configures training parameters: epochs=50, imgsz=640, batch=16, patience=15, rect=True.
3. Trains on the merged crop dataset (`datasets/merged_pest_dataset/data.yaml`).
4. Extracts and prints evaluation metrics (mAP@0.5, Precision, Recall, per-class AP).
5. Explicitly saves and displays the path to `best.pt`.
"""

import sys
import os
from pathlib import Path
import yaml

def check_ultralytics():
    """Ensure ultralytics is installed."""
    try:
        import ultralytics
        return ultralytics
    except ImportError:
        print("[!] Ultralytics is not installed. Install via: pip install ultralytics")
        sys.exit(1)


def train_baseline_model(data_yaml: str = "datasets/merged_pest_dataset/data.yaml",
                         epochs: int = 50,
                         imgsz: int = 640,
                         batch: int = 16,
                         patience: int = 15,
                         rect: bool = True):
    """
    Train YOLOv8n baseline model on merged crop pest dataset.
    """
    ultralytics = check_ultralytics()
    from ultralytics import YOLO
    
    yaml_path = Path(data_yaml).resolve()
    if not yaml_path.exists():
        raise FileNotFoundError(f"Dataset config not found at: {yaml_path}. Run Phase 1 first.")
        
    print("\n" + "="*70)
    print("            PHASE 2: BASELINE YOLOv8n MODEL TRAINING")
    print("="*70)
    print(f"Model Variant : YOLOv8 Nano (yolov8n.pt) [Strictly Edge-Optimized]")
    print(f"Dataset Config: {yaml_path}")
    print(f"Hyperparameters: Epochs={epochs}, Image Size={imgsz}, Batch={batch}, Patience={patience}, Rectangular Batches={rect}")
    print("="*70 + "\n")
    
    # Load lightweight YOLOv8n model
    model = YOLO("yolov8n.pt")
    
    # Train the model
    results = model.train(
        data=str(yaml_path),
        epochs=epochs,
        imgsz=imgsz,
        batch=batch,
        patience=patience,
        rect=rect,
        project="runs/detect",
        name="agroguard_baseline",
        exist_ok=True,
        verbose=True
    )
    
    # Path to saved best weights
    best_weights_path = Path(results.save_dir) / "weights" / "best.pt"
    
    print("\n" + "="*70)
    print("            PHASE 2.3: EVALUATION & METRICS SUMMARY")
    print("="*70)
    
    # Evaluate best model on validation set
    val_model = YOLO(str(best_weights_path))
    val_metrics = val_model.val(data=str(yaml_path), split="val", rect=rect)
    
    # Read class names from data.yaml
    with open(yaml_path, 'r', encoding='utf-8') as f:
        data_cfg = yaml.safe_load(f)
    class_names = data_cfg.get('names', [])
    if isinstance(class_names, dict):
        class_names = [class_names[i] for i in sorted(class_names.keys())]
        
    # Extract overall metrics
    metrics_box = val_metrics.box
    map50 = float(metrics_box.map50)
    map50_95 = float(metrics_box.map)
    mp = float(metrics_box.mp)  # mean precision
    mr = float(metrics_box.mr)  # mean recall
    
    print(f"\n[+] Overall Baseline Performance Metrics:")
    print(f"  - Precision   : {mp:.4f} ({mp*100:.2f}%)")
    print(f"  - Recall      : {mr:.4f} ({mr*100:.2f}%)")
    print(f"  - mAP@0.5     : {map50:.4f} ({map50*100:.2f}%)")
    print(f"  - mAP@0.5:0.95: {map50_95:.4f} ({map50_95*100:.2f}%)")
    
    # Per-class AP breakdown
    print("\nPer-Class AP@0.5 Breakdown:")
    print("-" * 65)
    print(f"{'Class ID':<10} | {'Class Name':<35} | {'AP@0.5':<12}")
    print("-" * 65)
    
    maps_per_class = metrics_box.maps
    for idx, cls_name in enumerate(class_names):
        ap = float(maps_per_class[idx]) if idx < len(maps_per_class) else 0.0
        status = " [!] LOW AP" if ap < 0.50 else " [OK]"
        print(f"{idx:<10} | {cls_name:<35} | {ap:.4f}{status}")
        
    print("-" * 65)
    print(f"\n[OK] Trained Best Weights Saved to: {best_weights_path}")
    print("="*70 + "\n")
    
    return {
        "best_weights_path": str(best_weights_path),
        "precision": mp,
        "recall": mr,
        "map50": map50,
        "map50_95": map50_95,
        "per_class_ap": {class_names[i]: float(maps_per_class[i]) for i in range(len(class_names))}
    }


if __name__ == "__main__":
    train_baseline_model()
