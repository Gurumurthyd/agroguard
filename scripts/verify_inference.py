import sys
from pathlib import Path
from PIL import Image

PROJECT_ROOT = Path(__file__).parent.parent
sys.path.insert(0, str(PROJECT_ROOT.resolve()))

from backend.model_service import AgroGuardModelService

def main():
    ms = AgroGuardModelService()
    print("=" * 65)
    print("AGROGUARD MODEL INFERENCE BENCHMARK VERIFICATION")
    print("=" * 65)
    print(f"Model Ready: {ms.is_ready}")
    print(f"Model Path:  {ms.model_path}")
    print(f"Total Pest Classes: {len(ms.class_names)}")
    print("=" * 65)

    tests = [
        ("sample_images/rice_brown_planthopper.png", "Rice", "rice_brown_planthopper"),
        ("sample_images/cotton_pink_bollworm.png", "Cotton", "cotton_pink_bollworm"),
        ("sample_images/tomato_leaf_miner.png", "Tomato", "tomato_tomato_leaf_miner"),
    ]

    all_passed = True
    for img_rel, crop, expected in tests:
        img_path = PROJECT_ROOT / img_rel
        if not img_path.exists():
            print(f"[!] Missing {img_rel}")
            continue

        im = Image.open(img_path)
        annotated, detections, latency, image_meta = ms.predict(im, crop_filter=crop, conf_threshold=0.10)

        print(f"\nTarget: {img_rel} (Selected Crop: {crop})")
        print(f"  Inference Latency: {latency} ms")
        if detections:
            top = detections[0]
            label = top["pest_label"]
            conf = top["confidence"]
            bbox = top["bbox"]
            rec = top["recommendation"]
            match = (label == expected)
            status = "MATCH (PASS)" if match else f"MISMATCH (Expected: {expected})"
            print(f"  Detected Label:    {label} ({conf * 100:.1f}%) -> {status}")
            print(f"  Bounding Box:      {bbox}")
            print(f"  ICAR Pesticide:    {rec.get('pesticide_name', 'N/A')} | Dosage: {rec.get('dosage', 'N/A')}")
            print(f"  Organic Option:    {rec.get('organic_alternative', 'N/A')[:65]}...")
            if not match:
                all_passed = False
        else:
            print("  Result: No detections found above confidence threshold.")
            all_passed = False

    print("\n" + "=" * 65)
    if all_passed:
        print("ALL BENCHMARKS VERIFIED SUCCESSFULLY!")
    else:
        print("BENCHMARKS COMPLETED (See details above).")
    print("=" * 65)

if __name__ == "__main__":
    main()
