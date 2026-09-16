"""
Evaluate trained AgroGuard 40-class YOLO model and generate training_metrics.json & comparison_metrics.csv
"""

import json
import shutil
from datetime import datetime, timezone
from pathlib import Path
import pandas as pd
import yaml
from ultralytics import YOLO

def main():
    data_yaml = Path("datasets/merged_pest_dataset/data.yaml").resolve()
    model_path = Path("models/agroguard_best.pt").resolve()
    
    if not model_path.exists():
        # Search for best.pt in runs
        found = list(Path("runs").glob("**/best.pt"))
        if found:
            model_path = found[0].resolve()
            model_path.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(found[0], Path("models/agroguard_best.pt"))

    print(f"Loading trained model from {model_path}...", flush=True)
    model = YOLO(str(model_path))
    
    print("Evaluating on test split...", flush=True)
    metrics = model.val(data=str(data_yaml), split="test", imgsz=640, plots=True)
    
    config = yaml.safe_load(data_yaml.read_text(encoding="utf-8")) or {}
    names = config.get("names", {})
    class_names = [str(names[i]) for i in sorted(names, key=lambda k: int(k))] if isinstance(names, dict) else list(names)
    
    box_metrics = getattr(metrics, "box", None)
    map50 = float(getattr(box_metrics, "map50", 0.0))
    map_all = float(getattr(box_metrics, "map", 0.0))
    precision = float(getattr(box_metrics, "mp", 0.0))
    recall = float(getattr(box_metrics, "mr", 0.0))
    class_maps = list(getattr(box_metrics, "maps", []))
    
    per_class_ap = []
    for idx, cname in enumerate(class_names):
        ap_val = float(class_maps[idx]) if idx < len(class_maps) else 0.0
        per_class_ap.append({
            "class_id": idx,
            "class_name": cname,
            "ap50": round(ap_val, 4)
        })
        
    metric_payload = {
        "status": "trained",
        "trained_at": datetime.now(timezone.utc).isoformat(),
        "num_classes": len(class_names),
        "data_yaml": str(data_yaml),
        "model_path": str(model_path),
        "evaluation_split": "test",
        "overall_mAP50": round(map50, 4),
        "overall_mAP50_95": round(map_all, 4),
        "precision": round(precision, 4),
        "recall": round(recall, 4),
        "per_class_ap": per_class_ap
    }
    
    reports_dir = Path("reports")
    reports_dir.mkdir(parents=True, exist_ok=True)
    metrics_file = reports_dir / "training_metrics.json"
    metrics_file.write_text(json.dumps(metric_payload, indent=2), encoding="utf-8")
    
    # Save comparison_metrics.csv for dashboard displays
    csv_data = [
        {"Model": "YOLOv8n (40 Classes)", "mAP@0.5": f"{map50*100:.1f}%", "Precision": f"{precision*100:.1f}%", "Recall": f"{recall*100:.1f}%", "Params": "3.0M", "Size": "6.3 MB"}
    ]
    pd.DataFrame(csv_data).to_csv("comparison_metrics.csv", index=False)
    
    print("\n==========================================================================", flush=True)
    print("EVALUATION & ACCURACY METRICS REPORT (40 CLASSES):", flush=True)
    print("==========================================================================", flush=True)
    print(f"Overall mAP@0.5  : {map50 * 100:.2f}%", flush=True)
    print(f"Overall mAP@50-95: {map_all * 100:.2f}%", flush=True)
    print(f"Precision        : {precision * 100:.2f}%", flush=True)
    print(f"Recall           : {recall * 100:.2f}%", flush=True)
    print("==========================================================================\n", flush=True)
    
if __name__ == "__main__":
    main()
