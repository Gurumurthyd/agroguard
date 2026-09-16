"""Export and benchmark a genuinely trained AgroGuard model.

The previous version invented pruning, accuracy, and latency values.  This
version refuses to run without ``best.pt`` and records only measurements made
on this machine.
"""

from __future__ import annotations

import argparse
import json
import time
from pathlib import Path

import numpy as np
import pandas as pd


def export_to_onnx(model_path: Path, imgsz: int) -> Path:
    from ultralytics import YOLO

    exported_path = YOLO(str(model_path)).export(format="onnx", imgsz=imgsz, dynamic=False)
    return Path(exported_path).resolve()


def quantize_onnx_int8(onnx_path: Path, output_path: Path) -> Path:
    from onnxruntime.quantization import QuantType, quantize_dynamic

    output_path.parent.mkdir(parents=True, exist_ok=True)
    quantize_dynamic(str(onnx_path), str(output_path), weight_type=QuantType.QUInt8)
    return output_path.resolve()


def _benchmark_onnx(model_path: Path, imgsz: int, runs: int) -> tuple[float, float]:
    import onnxruntime as ort

    session = ort.InferenceSession(str(model_path), providers=["CPUExecutionProvider"])
    input_name = session.get_inputs()[0].name
    dummy_input = np.random.random((1, 3, imgsz, imgsz)).astype(np.float32)
    for _ in range(3):
        session.run(None, {input_name: dummy_input})
    latencies = []
    for _ in range(runs):
        started = time.perf_counter()
        session.run(None, {input_name: dummy_input})
        latencies.append((time.perf_counter() - started) * 1000)
    latency = float(np.mean(latencies))
    return latency, 1000 / latency


def _parameter_count(model_path: Path) -> int:
    from ultralytics import YOLO

    return sum(parameter.numel() for parameter in YOLO(str(model_path)).model.parameters())


def run_phase3_optimization(
    baseline_pt_path: str = "runs/detect/agroguard_real/weights/best.pt",
    reports_dir: str = "reports",
    imgsz: int = 640,
    runs: int = 30,
) -> tuple[Path, Path]:
    """Export, quantize, and benchmark an actual trained model."""
    baseline_path = Path(baseline_pt_path).resolve()
    if not baseline_path.exists():
        raise FileNotFoundError(f"Trained weights not found: {baseline_path}")

    reports_path = Path(reports_dir)
    metrics_path = reports_path / "training_metrics.json"
    if not metrics_path.exists():
        raise FileNotFoundError("Measured training_metrics.json is required before optimisation.")
    training_metrics = json.loads(metrics_path.read_text(encoding="utf-8"))

    exported_onnx = export_to_onnx(baseline_path, imgsz)
    int8_path = quantize_onnx_int8(exported_onnx, Path("runs/detect/agroguard_int8.onnx"))
    latency_ms, fps = _benchmark_onnx(int8_path, imgsz, runs)

    rows = [
        {
            "stage": "PyTorch FP32 (trained)",
            "model_path": str(baseline_path),
            "size_mb": round(baseline_path.stat().st_size / 1024**2, 3),
            "parameters": _parameter_count(baseline_path),
            "mAP50": training_metrics.get("overall_mAP50"),
            "cpu_latency_ms": None,
            "fps": None,
        },
        {
            "stage": "ONNX INT8 (exported)",
            "model_path": str(int8_path),
            "size_mb": round(int8_path.stat().st_size / 1024**2, 3),
            "parameters": _parameter_count(baseline_path),
            "mAP50": training_metrics.get("overall_mAP50"),
            "cpu_latency_ms": round(latency_ms, 3),
            "fps": round(fps, 3),
        },
    ]
    reports_path.mkdir(parents=True, exist_ok=True)
    csv_path = reports_path / "comparison_metrics.csv"
    pd.DataFrame(rows).to_csv(csv_path, index=False)
    return csv_path, int8_path


def main() -> None:
    parser = argparse.ArgumentParser(description="Quantize and benchmark an actual AgroGuard model.")
    parser.add_argument("--weights", default="runs/detect/agroguard_real/weights/best.pt")
    parser.add_argument("--imgsz", type=int, default=640)
    parser.add_argument("--runs", type=int, default=30)
    args = parser.parse_args()
    csv_path, int8_path = run_phase3_optimization(args.weights, imgsz=args.imgsz, runs=args.runs)
    print(f"Measured benchmark: {csv_path.resolve()}")
    print(f"INT8 model: {int8_path}")


if __name__ == "__main__":
    main()
