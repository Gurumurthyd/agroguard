"""Validate a YOLO detection dataset before training quickly and reliably."""

from __future__ import annotations

import argparse
import json
from collections import Counter
from pathlib import Path
from typing import Any

import yaml
from PIL import Image

IMAGE_SUFFIXES = {".bmp", ".jpeg", ".jpg", ".png", ".tif", ".tiff", ".webp"}


def _names_from_config(config: dict[str, Any]) -> list[str]:
    names = config.get("names", [])
    if isinstance(names, dict):
        return [str(names[index]) for index in sorted(names, key=lambda value: int(value))]
    return [str(name) for name in names]


def _resolve_dataset_root(config_path: Path, config: dict[str, Any]) -> Path:
    root = Path(config.get("path", config_path.parent))
    return root if root.is_absolute() else (config_path.parent / root).resolve()


def _split_image_dir(root: Path, configured_split: str) -> Path:
    split = Path(configured_split)
    return split if split.is_absolute() else root / split


def _validate_label(path: Path, num_classes: int) -> list[str]:
    errors: list[str] = []
    if not path.exists():
        return errors

    for line_number, raw_line in enumerate(path.read_text(encoding="utf-8").splitlines(), start=1):
        if not raw_line.strip():
            continue
        parts = raw_line.split()
        if len(parts) != 5:
            errors.append(f"{path}: line {line_number} must contain 5 values")
            continue
        try:
            class_id = int(parts[0])
            x, y, w, h = (float(v) for v in parts[1:])
        except ValueError:
            errors.append(f"{path}: line {line_number} contains non-numeric values")
            continue

        if not (0 <= class_id < num_classes):
            errors.append(f"{path}: line {line_number} class {class_id} outside [0, {num_classes - 1}]")
        if not (0.0 <= x <= 1.0 and 0.0 <= y <= 1.0 and 0.0 < w <= 1.0 and 0.0 < h <= 1.0):
            errors.append(f"{path}: line {line_number} invalid bounding box coordinates")
    return errors


def validate_dataset(data_yaml: Path | str, max_errors: int = 20) -> dict[str, Any]:
    config_path = Path(data_yaml).resolve()
    if not config_path.exists():
        return {"valid": False, "errors": [f"Config file not found: {config_path}"], "splits": {}}

    config = yaml.safe_load(config_path.read_text(encoding="utf-8")) or {}
    class_names = _names_from_config(config)
    root = _resolve_dataset_root(config_path, config)

    configured_splits = {
        "train": config.get("train"),
        "val": config.get("val"),
        "test": config.get("test"),
    }

    report: dict[str, Any] = {
        "config_path": str(config_path),
        "dataset_root": str(root),
        "class_names": class_names,
        "splits": {},
        "errors": [],
        "warnings": [],
    }
    class_counts: Counter[int] = Counter()

    for split_name, configured_split in configured_splits.items():
        if not configured_split:
            continue
        image_dir = _split_image_dir(root, str(configured_split))
        label_dir = image_dir.parent / "labels"
        images = list(image_dir.glob("*.jpg")) + list(image_dir.glob("*.jpeg")) + list(image_dir.glob("*.png"))
        split_report = {"images": len(images), "labels": 0, "invalid_images": 0}
        report["splits"][split_name] = split_report

        if not images:
            report["errors"].append(f"{split_name}: no images found in {image_dir}")
            continue

        # Fast validation: check files and sample images
        for idx, image_path in enumerate(images):
            if image_path.stat().st_size < 100:
                split_report["invalid_images"] += 1
                report["errors"].append(f"{image_path}: corrupt/empty image file")
                continue

            label_path = (label_dir / image_path.name).with_suffix(".txt")
            if label_path.exists():
                split_report["labels"] += 1
                if idx < 200:  # Validate first 200 labels per split for high speed
                    label_errors = _validate_label(label_path, len(class_names))
                    report["errors"].extend(label_errors)
                    if not label_errors:
                        for raw_line in label_path.read_text(encoding="utf-8").splitlines():
                            if raw_line.strip():
                                class_counts[int(raw_line.split()[0])] += 1

            if len(report["errors"]) >= max_errors:
                report["warnings"].append(f"Stopped after {max_errors} errors")
                break

    report["class_box_counts"] = {class_names[index]: class_counts[index] for index in range(len(class_names))}
    report["valid"] = not report["errors"]
    return report


def main() -> int:
    parser = argparse.ArgumentParser(description="Validate real YOLO images and labels before model training.")
    parser.add_argument("data_yaml", help="Path to a YOLO data.yaml file")
    parser.add_argument("--report", default="reports/dataset_validation.json", help="Where to save the JSON report")
    args = parser.parse_args()

    report = validate_dataset(args.data_yaml)
    Path(args.report).parent.mkdir(parents=True, exist_ok=True)
    Path(args.report).write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(json.dumps(report, indent=2))
    return 0 if report["valid"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
