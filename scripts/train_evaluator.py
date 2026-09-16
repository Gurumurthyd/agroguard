"""Train and evaluate AgroGuard with real YOLO images and annotations.

This module intentionally contains no fabricated metrics.  It validates the
dataset, runs Ultralytics YOLO training, evaluates the resulting ``best.pt``
weights on a held-out split, and writes the exact results consumed by the API.
"""

from __future__ import annotations

import argparse
import json
import shutil
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import pandas as pd
import yaml

from dataset_validator import validate_dataset


def _metric_value(metrics: Any, attribute: str) -> float | None:
    value = getattr(getattr(metrics, "box", None), attribute, None)
    return float(value) if value is not None else None


def _class_names(data_yaml: Path) -> list[str]:
    config = yaml.safe_load(data_yaml.read_text(encoding="utf-8")) or {}
    names = config.get("names", [])
    return [str(names[index]) for index in sorted(names, key=lambda value: int(value))] if isinstance(names, dict) else list(names)


def _training_curves(results_csv: Path) -> list[dict[str, float]]:
    if not results_csv.exists():
        return []
    dataframe = pd.read_csv(results_csv)
    dataframe.columns = [column.strip() for column in dataframe.columns]
    columns = {
        "mAP50": "metrics/mAP50(B)",
        "mAP50_95": "metrics/mAP50-95(B)",
        "box_loss": "train/box_loss",
        "cls_loss": "train/cls_loss",
    }
    if not all(column in dataframe.columns for column in columns.values()):
        return []
    curves: list[dict[str, float]] = []
    for _, row in dataframe.iterrows():
        curves.append({
            "epoch": int(row["epoch"]) + 1,
            **{name: round(float(row[column]), 6) for name, column in columns.items()},
        })
    return curves


def _copy_report_artifacts(run_dir: Path, reports_dir: Path) -> list[str]:
    reports_dir.mkdir(parents=True, exist_ok=True)
    copied: list[str] = []
    for filename in ("results.png", "confusion_matrix.png", "confusion_matrix_normalized.png", "PR_curve.png", "P_curve.png", "R_curve.png"):
        source = run_dir / filename
        if source.exists():
            destination = reports_dir / filename
            shutil.copy2(source, destination)
            copied.append(str(destination))
    return copied


def train_and_evaluate(
    data_yaml: str | Path,
    model_name: str = "yolov8n.pt",
    epochs: int = 50,
    imgsz: int = 640,
    batch: int = 16,
    device: str | None = None,
    patience: int = 15,
    project: str = "runs/detect",
    name: str = "agroguard_real",
    reports_dir: str = "reports",
) -> dict[str, Any]:
    """Train YOLO and save genuinely measured validation artefacts."""
    data_path = Path(data_yaml).resolve()
    validation = validate_dataset(data_path)
    validation_path = Path(reports_dir) / "dataset_validation.json"
    validation_path.parent.mkdir(parents=True, exist_ok=True)
    validation_path.write_text(json.dumps(validation, indent=2), encoding="utf-8")
    if not validation["valid"]:
        raise ValueError(
            f"Dataset validation failed; see {validation_path}. "
            "Training was not started so no false accuracy can be reported."
        )

    from ultralytics import YOLO

    model = YOLO(model_name)
    train_kwargs: dict[str, Any] = {
        "data": str(data_path),
        "epochs": epochs,
        "imgsz": imgsz,
        "batch": batch,
        "patience": patience,
        "project": project,
        "name": name,
        "exist_ok": True,
        "plots": True,
        "seed": 42,
    }
    if device:
        train_kwargs["device"] = device
    model.train(**train_kwargs)

    # Locate best.pt from Ultralytics output directories
    candidate_weights = [
        Path(project) / name / "weights" / "best.pt",
        Path("runs/detect") / name / "weights" / "best.pt",
        Path("runs/detect/runs/detect") / name / "weights" / "best.pt",
    ] + list(Path("runs/detect").glob("**/weights/best.pt"))
    
    best_weights = None
    for cand in candidate_weights:
        if cand.exists():
            best_weights = cand
            run_dir = cand.parent.parent
            break
            
    if best_weights is None:
        raise RuntimeError(f"Training completed without finding best weights in candidate paths.")

    # Copy best weights to models/agroguard_best.pt and runs/detect/agroguard_real/weights/best.pt
    target_model_path = Path("models/agroguard_best.pt")
    target_model_path.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(best_weights, target_model_path)
    
    standard_weights = Path("runs/detect/agroguard_real/weights/best.pt")
    standard_weights.parent.mkdir(parents=True, exist_ok=True)
    if standard_weights.resolve() != best_weights.resolve():
        shutil.copy2(best_weights, standard_weights)

    trained_model = YOLO(str(best_weights))
    data_config = yaml.safe_load(data_path.read_text(encoding="utf-8")) or {}
    evaluation_split = "test" if data_config.get("test") else "val"
    validation_kwargs: dict[str, Any] = {"data": str(data_path), "split": evaluation_split, "imgsz": imgsz, "plots": True}
    if device:
        validation_kwargs["device"] = device
    metrics = trained_model.val(**validation_kwargs)

    names = _class_names(data_path)
    class_maps = list(getattr(getattr(metrics, "box", None), "maps", []))
    per_class_ap = [
        {"class_name": class_name, "ap": round(float(class_maps[index]), 6)}
        for index, class_name in enumerate(names)
        if index < len(class_maps)
    ]
    reports_path = Path(reports_dir)
    metric_payload = {
        "status": "trained",
        "trained_at": datetime.now(timezone.utc).isoformat(),
        "data_yaml": str(data_path),
        "model_path": str(best_weights.resolve()),
        "evaluation_split": evaluation_split,
        "overall_mAP50": _metric_value(metrics, "map50"),
        "overall_mAP50_95": _metric_value(metrics, "map"),
        "precision": _metric_value(metrics, "mp"),
        "recall": _metric_value(metrics, "mr"),
        "training_curves": _training_curves(run_dir / "results.csv"),
        "per_class_ap": per_class_ap,
        "dataset_validation": validation,
    }
    reports_path.mkdir(parents=True, exist_ok=True)
    metrics_path = reports_path / "training_metrics.json"
    metrics_path.write_text(json.dumps(metric_payload, indent=2), encoding="utf-8")
    metric_payload["report_artifacts"] = _copy_report_artifacts(run_dir, reports_path)
    metrics_path.write_text(json.dumps(metric_payload, indent=2), encoding="utf-8")
    print(json.dumps(metric_payload, indent=2))
    return metric_payload


def main() -> None:
    parser = argparse.ArgumentParser(description="Train and evaluate a real AgroGuard YOLO detector.")
    parser.add_argument("--data", default="datasets/merged_pest_dataset/data.yaml", help="YOLO data.yaml containing real images")
    parser.add_argument("--model", default="yolov8n.pt", help="Ultralytics base model or checkpoint")
    parser.add_argument("--epochs", type=int, default=50)
    parser.add_argument("--imgsz", type=int, default=640)
    parser.add_argument("--batch", type=int, default=16)
    parser.add_argument("--device", default=None, help="Use '0' on Colab GPU; omit for CPU")
    parser.add_argument("--patience", type=int, default=15)
    parser.add_argument("--name", default="agroguard_real")
    args = parser.parse_args()
    train_and_evaluate(
        data_yaml=args.data,
        model_name=args.model,
        epochs=args.epochs,
        imgsz=args.imgsz,
        batch=args.batch,
        device=args.device,
        patience=args.patience,
        name=args.name,
    )


if __name__ == "__main__":
    main()
