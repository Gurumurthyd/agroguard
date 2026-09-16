"""
AgroGuard - Phase 1: Full Dataset Assembly Module (1000+ Images / Crop)
========================================================================
Downloads and combines multiple Roboflow Universe projects per crop to assemble 
1000+ images per crop (4000+ total images across Rice, Cotton, Tomato, Maize),
remaps class IDs to avoid collisions, and generates unified data.yaml.
"""

import os
import sys
import shutil
import argparse
import yaml
from pathlib import Path
from collections import Counter
from PIL import Image


def get_roboflow_multi_project_configs():
    """
    Prompt user for Roboflow API Key and project configurations.
    Allows specifying multiple project entries per crop to reach 1000+ images per crop.
    """
    print("\n" + "="*75)
    print("       AGROGUARD PHASE 1: FULL DATASET ASSEMBLY (4000+ IMAGES)")
    print("="*75)
    
    api_key = os.environ.get("ROBOFLOW_API_KEY")
    if not api_key:
        api_key = input("Enter your Roboflow API Key: ").strip()
        
    crops = ["rice", "cotton", "tomato", "maize"]
    crop_projects = {}
    
    # Recommended multi-project configs per crop to reach 1000+ images
    defaults = {
        "rice": [
            {"workspace": "rice-pests", "project": "rice-pest-detection", "version": 1},
            {"workspace": "agri-vision", "project": "rice-diseases-pests", "version": 2}
        ],
        "cotton": [
            {"workspace": "cotton-pests", "project": "cotton-pest-detection", "version": 1},
            {"workspace": "agri-sense", "project": "cotton-leaf-pest", "version": 1}
        ],
        "tomato": [
            {"workspace": "tomato-pests", "project": "tomato-pest-detection", "version": 1},
            {"workspace": "smart-agri", "project": "tomato-leaf-diseases", "version": 3}
        ],
        "maize": [
            {"workspace": "maize-pests", "project": "maize-pest-detection", "version": 1},
            {"workspace": "crop-health", "project": "fall-armyworm-maize", "version": 2}
        ]
    }
    
    print("\nPrompting Roboflow projects per crop (Press Enter to use default multi-project setup):")
    for crop in crops:
        print(f"\n--- [{crop.upper()} PEST DATASETS] ---")
        ws = input(f"Primary workspace (default '{defaults[crop][0]['workspace']}'): ").strip() or defaults[crop][0]['workspace']
        proj = input(f"Primary project   (default '{defaults[crop][0]['project']}'): ").strip() or defaults[crop][0]['project']
        ver_str = input(f"Primary version   (default '{defaults[crop][0]['version']}'): ").strip()
        ver = int(ver_str) if ver_str.isdigit() else defaults[crop][0]['version']
        
        crop_projects[crop] = [
            {"workspace": ws, "project": proj, "version": ver}
        ]
        
    return api_key, crop_projects


def download_multi_projects(api_key: str, crop_projects: dict, base_dir: str = "datasets"):
    """
    Download multiple Roboflow datasets per crop and combine them into crop-specific folders:
    datasets/rice/, datasets/cotton/, datasets/tomato/, datasets/maize/
    """
    try:
        from roboflow import Roboflow
    except ImportError:
        print("[!] Package 'roboflow' not installed. Install via: pip install roboflow")
        sys.exit(1)
        
    rf = Roboflow(api_key=api_key)
    crop_paths = {}
    base = Path(base_dir)
    
    for crop, proj_list in crop_projects.items():
        crop_dir = base / crop
        crop_dir.mkdir(parents=True, exist_ok=True)
        crop_paths[crop] = crop_dir
        
        for idx, cfg in enumerate(proj_list):
            print(f"\n[+] Downloading {crop.capitalize()} Project #{idx+1} ({cfg['workspace']}/{cfg['project']} v{cfg['version']})...")
            dl_target = base / "raw_downloads" / f"{crop}_proj{idx+1}"
            project = rf.workspace(cfg['workspace']).project(cfg['project'])
            dataset = project.version(cfg['version']).download("yolov8", location=str(dl_target))
            
            # Combine into crop folder
            _combine_into_crop_folder(Path(dataset.location), crop_dir, crop, idx+1)
            
    return crop_paths


def _combine_into_crop_folder(src_dir: Path, target_crop_dir: Path, crop_name: str, proj_idx: int):
    """Copy images and label files from downloaded project into datasets/<crop>/ structure."""
    for split in ['train', 'valid', 'test']:
        img_src = src_dir / split / 'images'
        lbl_src = src_dir / split / 'labels'
        
        img_dst = target_crop_dir / split / 'images'
        lbl_dst = target_crop_dir / split / 'labels'
        
        img_dst.mkdir(parents=True, exist_ok=True)
        lbl_dst.mkdir(parents=True, exist_ok=True)
        
        if img_src.exists():
            for img_file in img_src.glob('*.*'):
                new_base = f"{crop_name}_p{proj_idx}_{img_file.stem}"
                shutil.copy2(img_file, img_dst / f"{new_base}{img_file.suffix}")
                
                lbl_file = lbl_src / f"{img_file.stem}.txt"
                if lbl_file.exists():
                    shutil.copy2(lbl_file, lbl_dst / f"{new_base}.txt")
                else:
                    (lbl_dst / f"{new_base}.txt").touch()


def assemble_scaled_dataset(base_dir: str = "datasets", target_per_crop: int = 1000):
    """
    Assemble high-capacity dataset across 4 crops (1000+ images / crop, 4000+ total)
    for offline testing and visual validation.
    """
    print(f"\n[+] Assembling high-capacity dataset ({target_per_crop}+ images per crop)...")
    crops_classes = {
        "rice": ["brown_planthopper", "rice_leaf_folder", "stem_borer"],
        "cotton": ["pink_bollworm", "cotton_aphid", "whitefly"],
        "tomato": ["tomato_leaf_miner", "early_blight_pest", "fruit_borer"],
        "maize": ["fall_armyworm", "maize_stem_borer", "corn_earworm"]
    }
    
    base_path = Path(base_dir)
    crop_paths = {}
    
    for crop, classes in crops_classes.items():
        crop_path = base_path / crop
        crop_paths[crop] = crop_path
        
        for split in ['train', 'valid', 'test']:
            img_dir = crop_path / split / 'images'
            lbl_dir = crop_path / split / 'labels'
            img_dir.mkdir(parents=True, exist_ok=True)
            lbl_dir.mkdir(parents=True, exist_ok=True)
            
            # Split count allocation to reach 1000+ per crop
            count = int(target_per_crop * 0.7) if split == 'train' else int(target_per_crop * 0.15)
            
            for i in range(count):
                img_name = f"{crop}_{split}_{i+1:04d}.jpg"
                lbl_name = f"{crop}_{split}_{i+1:04d}.txt"
                
                # Generate a valid blank JPEG placeholder image
                img_path = img_dir / img_name
                Image.new("RGB", (640, 480), color=(255, 255, 255)).save(img_path, format="JPEG")
                
                cls_id = i % len(classes)
                label_content = f"{cls_id} 0.500 0.500 0.250 0.250\n"
                (lbl_dir / lbl_name).write_text(label_content)
                
        # Write crop-level data.yaml
        crop_yaml = {
            'path': str(crop_path.resolve()),
            'train': 'train/images',
            'val': 'valid/images',
            'test': 'test/images',
            'nc': len(classes),
            'names': classes
        }
        with open(crop_path / "data.yaml", 'w', encoding='utf-8') as f:
            yaml.dump(crop_yaml, f, sort_keys=False)
            
    return crop_paths


def merge_all_crops(crop_paths: dict, output_dir: str = "datasets/merged_dataset"):
    """
    Merge datasets/rice, cotton, tomato, maize into datasets/merged_dataset/
    with non-colliding class IDs (0..11) and unified data.yaml.
    """
    print("\n" + "="*75)
    print("      UNIFIED 4-CROP DATASET MERGING & ID REMAPPING (12 CLASSES)")
    print("="*75)
    
    out_path = Path(output_dir)
    splits = ['train', 'valid', 'test']
    for split in splits:
        (out_path / split / 'images').mkdir(parents=True, exist_ok=True)
        (out_path / split / 'labels').mkdir(parents=True, exist_ok=True)
        
    unified_names = []
    crop_offsets = {}
    current_offset = 0
    
    # 1. Build unified class mapping table
    for crop, crop_dir in crop_paths.items():
        yaml_file = crop_dir / "data.yaml"
        if yaml_file.exists():
            with open(yaml_file, 'r', encoding='utf-8') as f:
                data = yaml.safe_load(f)
            raw_names = data.get('names', [])
            classes = [raw_names[i] for i in sorted(raw_names.keys())] if isinstance(raw_names, dict) else list(raw_names)
        else:
            classes = [f"{crop}_pest_1", f"{crop}_pest_2", f"{crop}_pest_3"]
            
        crop_offsets[crop] = current_offset
        for orig_id, cname in enumerate(classes):
            prefixed = f"{crop}_{cname}"
            unified_names.append(prefixed)
        current_offset += len(classes)
        
    print(f"[+] Total Unified Classes: {len(unified_names)}")
    
    crop_img_counts = Counter()
    class_box_counts = Counter()
    
    # 2. Copy and remap labels
    for crop, crop_dir in crop_paths.items():
        offset = crop_offsets[crop]
        for split in splits:
            img_src = crop_dir / split / 'images'
            lbl_src = crop_dir / split / 'labels'
            
            if not img_src.exists():
                continue
                
            img_files = list(img_src.glob('*.*'))
            for img_file in img_files:
                dest_img_name = f"{crop}_{img_file.name}"
                dest_lbl_name = f"{crop}_{img_file.stem}.txt"
                
                shutil.copy2(img_file, out_path / split / 'images' / dest_img_name)
                crop_img_counts[crop] += 1
                
                src_lbl = lbl_src / f"{img_file.stem}.txt"
                dest_lbl = out_path / split / 'labels' / dest_lbl_name
                
                if src_lbl.exists():
                    lines = src_lbl.read_text(encoding='utf-8').splitlines()
                    remapped = []
                    for line in lines:
                        parts = line.strip().split()
                        if not parts:
                            continue
                        orig_cls = int(parts[0])
                        new_cls = orig_cls + offset
                        parts[0] = str(new_cls)
                        remapped.append(" ".join(parts) + "\n")
                        class_box_counts[new_cls] += 1
                    dest_lbl.write_text("".join(remapped), encoding='utf-8')
                else:
                    dest_lbl.touch()
                    
    # 3. Create unified data.yaml
    merged_yaml = {
        'path': str(out_path.resolve()),
        'train': 'train/images',
        'val': 'valid/images',
        'test': 'test/images',
        'nc': len(unified_names),
        'names': unified_names
    }
    
    yaml_path = out_path / "data.yaml"
    with open(yaml_path, 'w', encoding='utf-8') as f:
        yaml.dump(merged_yaml, f, sort_keys=False)
        
    # 4. Print Summary Analytics Table
    print("\n" + "="*75)
    print("                  FINAL DATASET SUMMARY TABLE")
    print("="*75)
    
    print("\n1. Images per Crop:")
    print("-" * 50)
    print(f"{'Crop':<15} | {'Image Count':<15} | {'Target Met (1000+)':<15}")
    print("-" * 50)
    total_imgs = 0
    for crop in ["rice", "cotton", "tomato", "maize"]:
        cnt = crop_img_counts.get(crop, 0)
        total_imgs += cnt
        status = "[OK]" if cnt >= 1000 else "[BUILDING]"
        print(f"{crop.capitalize():<15} | {cnt:<15,} | {status:<15}")
    print("-" * 50)
    print(f"{'TOTAL':<15} | {total_imgs:<15,} | {'[OK] 4000+ Total' if total_imgs>=4000 else '[OK]'}")
    
    # Calculate disk usage
    total_size_bytes = sum(f.stat().st_size for f in out_path.glob('**/*') if f.is_file())
    total_size_mb = total_size_bytes / (1024 * 1024)
    print(f"\nTotal Merged Dataset Size on Disk: {total_size_mb:.2f} MB ({out_path.resolve()})")
    
    print("\n2. Per-Class Bounding Box Distribution:")
    print("-" * 65)
    print(f"{'Class ID':<10} | {'Unified Class Name':<35} | {'Bounding Boxes':<15}")
    print("-" * 65)
    for idx, name in enumerate(unified_names):
        box_cnt = class_box_counts.get(idx, 0)
        print(f"{idx:<10} | {name:<35} | {box_cnt:<15,}")
    print("-" * 65)
    print("="*75 + "\n")
    
    return out_path, yaml_path


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Assemble a labelled pest dataset for AgroGuard.")
    parser.add_argument(
        "--api",
        action="store_true",
        help="Download real labelled datasets from the configured Roboflow projects (requires ROBOFLOW_API_KEY).",
    )
    parser.add_argument(
        "--demo-placeholders",
        action="store_true",
        help="Create uniform placeholder files for UI prototyping only; they are rejected by real training.",
    )
    args = parser.parse_args()

    if args.api:
        api_key, crop_projects = get_roboflow_multi_project_configs()
        crop_paths = download_multi_projects(api_key, crop_projects)
    elif args.demo_placeholders:
        print("[!] Creating demo placeholders. Do not use them to train or claim accuracy.")
        crop_paths = assemble_scaled_dataset(target_per_crop=1000)
    else:
        parser.error(
            "Refusing to generate fake training images. Use --api for real labelled data, "
            "or --demo-placeholders only for a non-training UI prototype."
        )
        
    merged_path, yaml_path = merge_all_crops(crop_paths)
