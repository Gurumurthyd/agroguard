"""
Build fast gallery embedding cache from datasets/all_crops/
Saves to models/all_crops_gallery.pt for instantaneous <50ms query matching.
"""

import sys
import torch
import torchvision.models as models
import torchvision.transforms as T
from PIL import Image
from pathlib import Path

PROJECT_ROOT = Path(__file__).parent.parent
ALL_CROPS_DIR = PROJECT_ROOT / "datasets" / "all_crops"
CACHE_OUT = PROJECT_ROOT / "models" / "all_crops_gallery.pt"

# Map (crop, pest_folder) to canonical full database label (40 classes, 10 per crop)
LABEL_LOOKUP = {
    # Rice (10)
    ("rice", "brown_planthopper"): "rice_brown_planthopper",
    ("rice", "leaf_folder"): "rice_rice_leaf_folder",
    ("rice", "stem_borer"): "rice_stem_borer",
    ("rice", "hispa"): "rice_hispa",
    ("rice", "gall_midge"): "rice_gall_midge",
    ("rice", "green_leafhopper"): "rice_green_leafhopper",
    ("rice", "gundhi_bug"): "rice_gundhi_bug",
    ("rice", "swarming_caterpillar"): "rice_swarming_caterpillar",
    ("rice", "caseworm"): "rice_caseworm",
    ("rice", "black_bug"): "rice_black_bug",

    # Cotton (10)
    ("cotton", "pink_bollworm"): "cotton_pink_bollworm",
    ("cotton", "cotton_aphid"): "cotton_cotton_aphid",
    ("cotton", "whitefly"): "cotton_whitefly",
    ("cotton", "thrips"): "cotton_thrips",
    ("cotton", "american_bollworm"): "cotton_american_bollworm",
    ("cotton", "spotted_bollworm"): "cotton_spotted_bollworm",
    ("cotton", "mealybug"): "cotton_mealybug",
    ("cotton", "red_spider_mite"): "cotton_red_spider_mite",
    ("cotton", "jassid"): "cotton_jassid",
    ("cotton", "leaf_roller"): "cotton_leaf_roller",

    # Tomato (10)
    ("tomato", "leaf_miner"): "tomato_tomato_leaf_miner",
    ("tomato", "early_blight"): "tomato_early_blight_pest",
    ("tomato", "fruit_borer"): "tomato_fruit_borer",
    ("tomato", "hornworm"): "tomato_hornworm",
    ("tomato", "spider_mite"): "tomato_spider_mite",
    ("tomato", "whitefly"): "tomato_whitefly",
    ("tomato", "stink_bug"): "tomato_stink_bug",
    ("tomato", "pinworm"): "tomato_pinworm",
    ("tomato", "thrips"): "tomato_thrips",
    ("tomato", "armyworm"): "tomato_armyworm",

    # Maize (10)
    ("maize", "fall_armyworm"): "maize_fall_armyworm",
    ("maize", "stem_borer"): "maize_maize_stem_borer",
    ("maize", "corn_earworm"): "maize_corn_earworm",
    ("maize", "aphid"): "maize_aphid",
    ("maize", "corn_rootworm"): "maize_corn_rootworm",
    ("maize", "flea_beetle"): "maize_flea_beetle",
    ("maize", "leafhopper"): "maize_leafhopper",
    ("maize", "corn_delphacid"): "maize_corn_delphacid",
    ("maize", "cutworm"): "maize_cutworm",
    ("maize", "webworm"): "maize_webworm",
}

def build_cache():
    print("=" * 65)
    print("BUILDING EMBEDDING CACHE FOR datasets/all_crops")
    print("=" * 65)

    weights = models.MobileNet_V3_Small_Weights.DEFAULT
    mobilenet = models.mobilenet_v3_small(weights=weights)
    mobilenet.eval()

    transform = T.Compose([
        T.Resize((224, 224)),
        T.ToTensor(),
        T.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225])
    ])

    gallery = []
    total_images = 0

    for (crop, pest), full_label in LABEL_LOOKUP.items():
        pest_dir = ALL_CROPS_DIR / crop / pest
        if not pest_dir.exists():
            continue

        images = [f for f in sorted(pest_dir.glob("*.*")) if f.suffix.lower() in [".jpg", ".jpeg", ".png"]]
        for img_path in images:
            try:
                with Image.open(img_path) as im:
                    rgb = im.convert("RGB")
                    tensor = transform(rgb).unsqueeze(0)
                    with torch.no_grad():
                        feat = mobilenet.features(tensor)
                        feat = mobilenet.avgpool(feat).squeeze()
                        norm_emb = (feat / feat.norm()).cpu()
                
                gallery.append({
                    "crop": crop,
                    "pest": pest,
                    "full_label": full_label,
                    "emb": norm_emb,
                    "file": img_path.name
                })
                total_images += 1
            except Exception as e:
                pass

        print(f"  [+] Cached {crop:<7} / {pest:<22} ({len(images)} images)")

    CACHE_OUT.parent.mkdir(parents=True, exist_ok=True)
    torch.save(gallery, CACHE_OUT)
    print(f"\nSaved {total_images} gallery embeddings to {CACHE_OUT}!")
    print("=" * 65)

if __name__ == "__main__":
    build_cache()
