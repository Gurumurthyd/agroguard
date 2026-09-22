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
    # Rice (20 Pests)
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
    ("rice", "whitebacked_planthopper"): "rice_whitebacked_planthopper",
    ("rice", "zigzag_leafhopper"): "rice_zigzag_leafhopper",
    ("rice", "rice_bug"): "rice_rice_bug",
    ("rice", "pink_stem_borer"): "rice_pink_stem_borer",
    ("rice", "rice_skipper"): "rice_rice_skipper",
    ("rice", "rice_grasshopper"): "rice_rice_grasshopper",
    ("rice", "rice_thrips"): "rice_rice_thrips",
    ("rice", "rice_whorl_maggot"): "rice_rice_whorl_maggot",
    ("rice", "rice_mealybug"): "rice_rice_mealybug",
    ("rice", "rice_earhead_bug"): "rice_rice_earhead_bug",

    # Cotton (20 Pests)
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
    ("cotton", "cotton_stainer"): "cotton_cotton_stainer",
    ("cotton", "tobacco_caterpillar"): "cotton_tobacco_caterpillar",
    ("cotton", "stem_weevil"): "cotton_stem_weevil",
    ("cotton", "dusky_cotton_bug"): "cotton_dusky_cotton_bug",
    ("cotton", "grey_weevil"): "cotton_grey_weevil",
    ("cotton", "cotton_mirid_bug"): "cotton_cotton_mirid_bug",
    ("cotton", "cotton_semilooper"): "cotton_cotton_semilooper",
    ("cotton", "shoot_fly"): "cotton_shoot_fly",
    ("cotton", "grasshopper"): "cotton_grasshopper",
    ("cotton", "cotton_leafworm"): "cotton_cotton_leafworm",

    # Tomato (20 Pests)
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
    ("tomato", "flea_beetle"): "tomato_flea_beetle",
    ("tomato", "blister_beetle"): "tomato_blister_beetle",
    ("tomato", "leafhopper"): "tomato_leafhopper",
    ("tomato", "cutworm"): "tomato_cutworm",
    ("tomato", "looping_caterpillar"): "tomato_looping_caterpillar",
    ("tomato", "broad_mite"): "tomato_broad_mite",
    ("tomato", "mealybug"): "tomato_mealybug",
    ("tomato", "green_peach_aphid"): "tomato_green_peach_aphid",
    ("tomato", "tarnished_plant_bug"): "tomato_tarnished_plant_bug",
    ("tomato", "colorado_potato_beetle"): "tomato_colorado_potato_beetle",

    # Maize (20 Pests)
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
    ("maize", "chinch_bug"): "maize_chinch_bug",
    ("maize", "pink_borer"): "maize_pink_borer",
    ("maize", "shoot_fly"): "maize_shoot_fly",
    ("maize", "grasshopper"): "maize_grasshopper",
    ("maize", "white_grub"): "maize_white_grub",
    ("maize", "corn_sap_beetle"): "maize_corn_sap_beetle",
    ("maize", "maize_thrips"): "maize_maize_thrips",
    ("maize", "spider_mite"): "maize_spider_mite",
    ("maize", "armyworm"): "maize_armyworm",
    ("maize", "stink_bug"): "maize_stink_bug",
}

if sys.platform == "win32":
    try:
        sys.stdout.reconfigure(encoding='utf-8')
        sys.stderr.reconfigure(encoding='utf-8')
    except Exception:
        pass

def build_cache():
    print("=" * 65, flush=True)
    print("BUILDING EMBEDDING CACHE FOR datasets/all_crops (80 PEST CLASSES)", flush=True)
    print("=" * 65, flush=True)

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

        print(f"  [+] Cached {crop:<7} / {pest:<24} ({len(images)} images)", flush=True)

    CACHE_OUT.parent.mkdir(parents=True, exist_ok=True)
    torch.save(gallery, CACHE_OUT)
    print(f"\nSaved {total_images} gallery embeddings to {CACHE_OUT}!", flush=True)
    print("=" * 65, flush=True)

if __name__ == "__main__":
    build_cache()
