"""
AgroGuard - Phase 1: Dataset Acquisition & Merging Module
===========================================================
This module handles:
1. Downloading 4 crop pest datasets (Rice, Cotton, Tomato, Maize) from Roboflow in YOLOv8 format.
2. Inspecting individual dataset class definitions from data.yaml.
3. Merging train/valid/test images and labels into a unified dataset.
4. Remapping class IDs to avoid collisions (e.g. Rice 0..2 -> 0..2, Cotton 0..2 -> 3..5, etc.).
5. Generating a single merged data.yaml file and summarizing dataset metrics.
"""

import os
import shutil
import yaml
from pathlib import Path
from collections import Counter
from PIL import Image


def get_roboflow_credentials():
    """
    Prompt the user or retrieve configuration for Roboflow API Key and project details
    for 4 target crops: Rice, Cotton, Tomato, Maize.
    Returns a dictionary of project configurations.
    """
    print("\n" + "="*70)
    print("      AGROGUARD: ROBOFLOW DATASET ACQUISITION CONFIGURATION")
    print("="*70)
    
    api_key = os.environ.get("ROBOFLOW_API_KEY")
    if not api_key:
        api_key = input("Enter your Roboflow API Key: ").strip()
    
    crops = ["rice", "cotton", "tomato", "maize"]
    dataset_configs = {}
    
    # Recommended public Roboflow Universe default projects if inputs left blank
    defaults = {
        "rice": {"workspace": "rice-pests", "project": "rice-pest-detection", "version": 1},
        "cotton": {"workspace": "cotton-pests", "project": "cotton-pest-detection", "version": 1},
        "tomato": {"workspace": "tomato-pests", "project": "tomato-pest-detection", "version": 1},
        "maize": {"workspace": "maize-pests", "project": "maize-pest-detection", "version": 1},
    }
    
    print("\nPlease enter dataset details for each crop (Press Enter to use defaults):")
    for crop in crops:
        print(f"\n--- [{crop.upper()} PEST DATASET] ---")
        ws = input(f"Workspace name (default '{defaults[crop]['workspace']}'): ").strip() or defaults[crop]['workspace']
        proj = input(f"Project name   (default '{defaults[crop]['project']}'): ").strip() or defaults[crop]['project']
        ver_str = input(f"Version number (default '{defaults[crop]['version']}'): ").strip()
        ver = int(ver_str) if ver_str.isdigit() else defaults[crop]['version']
        
        dataset_configs[crop] = {
            "workspace": ws,
            "project": proj,
            "version": ver
        }
        
    return api_key, dataset_configs


def download_datasets(api_key: str, dataset_configs: dict, base_download_dir: str = "datasets/raw"):
    """
    Download the 4 Roboflow datasets using the roboflow Python SDK into base_download_dir.
    """
    try:
        from roboflow import Roboflow
    except ImportError:
        raise ImportError("The 'roboflow' package is required. Install it via: pip install roboflow")
        
    rf = Roboflow(api_key=api_key)
    downloaded_paths = {}
    
    base_dir = Path(base_download_dir)
    base_dir.mkdir(parents=True, exist_ok=True)
    
    for crop, cfg in dataset_configs.items():
        print(f"\n[+] Downloading {crop.capitalize()} Pest Dataset ({cfg['workspace']}/{cfg['project']} v{cfg['version']})...")
        project = rf.workspace(cfg['workspace']).project(cfg['project'])
        dataset = project.version(cfg['version']).download("yolov8", location=str(base_dir / crop))
        downloaded_paths[crop] = Path(dataset.location)
        print(f"    -> Downloaded to: {downloaded_paths[crop]}")
        
    return downloaded_paths


def inspect_datasets(dataset_paths: dict):
    """
    Inspect each dataset's data.yaml and print class names and counts.
    Returns metadata dict containing original class mappings for each crop.
    """
    print("\n" + "="*70)
    print("            PHASE 1.2: INDIVIDUAL DATASET INSPECTION")
    print("="*70)
    
    dataset_metadata = {}
    
    for crop, path in dataset_paths.items():
        yaml_file = Path(path) / "data.yaml"
        if not yaml_file.exists():
            print(f"[!] Warning: {yaml_file} does not exist!")
            continue
            
        with open(yaml_file, 'r', encoding='utf-8') as f:
            data = yaml.safe_load(f)
            
        names = data.get('names', [])
        # Convert names list or dict to standard list
        if isinstance(names, dict):
            names_list = [names[i] for i in sorted(names.keys())]
        else:
            names_list = list(names)
            
        print(f"\nCrop: {crop.capitalize()}")
        print(f"  Data YAML Path : {yaml_file}")
        print(f"  Class Count    : {len(names_list)}")
        print(f"  Class Names    : {names_list}")
        
        dataset_metadata[crop] = {
            "path": Path(path),
            "original_classes": names_list,
            "yaml_data": data
        }
        
    return dataset_metadata


def merge_datasets(dataset_metadata: dict, output_dir: str = "datasets/merged_pest_dataset"):
    """
    Merge all downloaded datasets into a unified dataset layout:
    - combined train/valid/test images and labels
    - remapped class IDs so there are no collisions
    - unified data.yaml
    - class distribution analytics
    """
    print("\n" + "="*70)
    print("            PHASE 1.3: UNIFIED DATASET MERGING & ID REMAPPING")
    print("="*70)
    
    out_path = Path(output_dir)
    splits = ['train', 'valid', 'test']
    
    # Create target directory structure
    for split in splits:
        (out_path / split / 'images').mkdir(parents=True, exist_ok=True)
        (out_path / split / 'labels').mkdir(parents=True, exist_ok=True)
        
    unified_class_names = []
    crop_class_offsets = {}
    
    # 1. Build unified class mapping
    current_offset = 0
    print("\n--- Class Remapping Table ---")
    for crop, meta in dataset_metadata.items():
        orig_classes = meta["original_classes"]
        crop_class_offsets[crop] = current_offset
        print(f"\n{crop.upper()} Classes (Original IDs 0..{len(orig_classes)-1}):")
        
        for orig_id, name in enumerate(orig_classes):
            new_id = current_offset + orig_id
            prefixed_name = f"{crop}_{name}"  # Ensure clarity across crops
            unified_class_names.append(prefixed_name)
            print(f"  - Original ID {orig_id} ('{name}') -> Merged ID {new_id} ('{prefixed_name}')")
            
        current_offset += len(orig_classes)
        
    print(f"\nTotal Unified Class Count: {len(unified_class_names)}")
    
    # Track class frequencies
    class_box_counts = Counter()
    split_image_counts = Counter()
    
    # 2. Process and copy files with remapping
    for crop, meta in dataset_metadata.items():
        offset = crop_class_offsets[crop]
        src_root = meta["path"]
        
        print(f"\n[+] Processing files for crop: {crop.capitalize()} (ID Offset = +{offset})...")
        
        for split in splits:
            img_dir = src_root / split / 'images'
            lbl_dir = src_root / split / 'labels'
            
            # Fallback if split folder name differs
            if not img_dir.exists():
                img_dir = src_root / split
                lbl_dir = src_root / split
                
            if not img_dir.exists():
                print(f"    [!] Split '{split}' missing for {crop}, skipping...")
                continue
                
            image_extensions = ('.jpg', '.jpeg', '.png', '.bmp', '.JPG', '.JPEG', '.PNG')
            image_files = [f for f in img_dir.glob('*') if f.suffix in image_extensions]
            
            for img_file in image_files:
                # Target filenames with crop prefix to avoid collisions across datasets
                new_filename_base = f"{crop}_{img_file.stem}"
                new_img_name = f"{new_filename_base}{img_file.suffix}"
                new_lbl_name = f"{new_filename_base}.txt"
                
                dest_img_path = out_path / split / 'images' / new_img_name
                dest_lbl_path = out_path / split / 'labels' / new_lbl_name
                
                # Copy image file
                shutil.copy2(img_file, dest_img_path)
                split_image_counts[split] += 1
                
                # Process corresponding label file
                src_lbl_path = lbl_dir / f"{img_file.stem}.txt"
                if src_lbl_path.exists():
                    remapped_lines = []
                    with open(src_lbl_path, 'r', encoding='utf-8') as lf:
                        lines = lf.readlines()
                        
                    for line in lines:
                        parts = line.strip().split()
                        if not parts:
                            continue
                        orig_cls_id = int(parts[0])
                        new_cls_id = orig_cls_id + offset
                        parts[0] = str(new_cls_id)
                        remapped_lines.append(" ".join(parts) + "\n")
                        class_box_counts[new_cls_id] += 1
                        
                    with open(dest_lbl_path, 'w', encoding='utf-8') as lf:
                        lf.writelines(remapped_lines)
                else:
                    # Create empty label file if background image with no objects
                    dest_lbl_path.touch()
                    
    # 3. Create unified data.yaml
    merged_yaml_content = {
        'path': str(out_path.resolve()),
        'train': 'train/images',
        'val': 'valid/images',
        'test': 'test/images',
        'nc': len(unified_class_names),
        'names': unified_class_names
    }
    
    merged_yaml_path = out_path / "data.yaml"
    with open(merged_yaml_path, 'w', encoding='utf-8') as f:
        yaml.dump(merged_yaml_content, f, sort_keys=False)
        
    print(f"\n[+] Unified data.yaml generated at: {merged_yaml_path}")
    
    # 4. Print class distribution and balance report
    print("\n" + "="*70)
    print("            PHASE 1.4: MERGED DATASET ANALYTICS REPORT")
    print("="*70)
    print(f"Total Merged Classes: {len(unified_class_names)}")
    print(f"Image Split Distribution: {dict(split_image_counts)}")
    print("\nPer-Class Bounding Box Sample Counts:")
    print("-" * 60)
    print(f"{'Class ID':<10} | {'Class Name':<35} | {'Bounding Box Count':<15}")
    print("-" * 60)
    for idx, name in enumerate(unified_class_names):
        count = class_box_counts.get(idx, 0)
        warning = " [!] LOW SAMPLES" if count < 50 else ""
        print(f"{idx:<10} | {name:<35} | {count:<15}{warning}")
    print("-" * 60)
    
    return out_path, merged_yaml_path


def verify_folder_structure(merged_dataset_path: Path):
    """
    Verify and print the folder structure summary of the merged dataset.
    """
    print("\n" + "="*70)
    print("         PHASE 1 VERIFICATION: FOLDER STRUCTURE SUMMARY")
    print("="*70)
    
    if not merged_dataset_path.exists():
        print(f"[!] Error: {merged_dataset_path} does not exist.")
        return False
        
    print(f"Root Directory: {merged_dataset_path.resolve()}")
    for item in sorted(merged_dataset_path.glob("**/*")):
        if item.is_dir():
            files = list(item.glob("*"))
            file_count = len([f for f in files if f.is_file()])
            rel_path = item.relative_to(merged_dataset_path)
            print(f"  [DIR]  {rel_path} ({file_count} files)")
        elif item.name == "data.yaml":
            print(f"  [FILE] data.yaml (Unified Dataset Config)")
            
    print("\n[OK] Phase 1 Dataset Acquisition & Merging successfully completed!")
    return True


def create_mock_crop_datasets(base_dir: str = "datasets/raw"):
    """
    Generate synthetic sample datasets for Rice, Cotton, Tomato, Maize pests
    to allow local offline verification of the dataset merging pipeline.
    """
    print("\n[+] Generating synthetic sample datasets for local testing...")
    crops_classes = {
        "rice": ["brown_planthopper", "rice_leaf_folder", "stem_borer"],
        "cotton": ["pink_bollworm", "cotton_aphid", "whitefly"],
        "tomato": ["tomato_leaf_miner", "early_blight_pest", "fruit_borer"],
        "maize": ["fall_armyworm", "maize_stem_borer", "corn_earworm"]
    }
    
    downloaded_paths = {}
    base_path = Path(base_dir)
    
    for crop, classes in crops_classes.items():
        crop_path = base_path / crop
        downloaded_paths[crop] = crop_path
        
        for split in ['train', 'valid', 'test']:
            img_dir = crop_path / split / 'images'
            lbl_dir = crop_path / split / 'labels'
            img_dir.mkdir(parents=True, exist_ok=True)
            lbl_dir.mkdir(parents=True, exist_ok=True)
            
            # Create sample mock images & labels per split
            num_samples = 8 if split == 'train' else 3
            for i in range(num_samples):
                img_name = f"sample_{crop}_{i+1}.jpg"
                lbl_name = f"sample_{crop}_{i+1}.txt"
                
                # Generate a valid blank JPEG placeholder image
                img_path = img_dir / img_name
                Image.new("RGB", (640, 480), color=(255, 255, 255)).save(img_path, format="JPEG")
                
                # Write YOLO format mock label line: class_id x_center y_center width height
                cls_id = i % len(classes)
                label_line = f"{cls_id} 0.500 0.500 0.300 0.300\n"
                (lbl_dir / lbl_name).write_text(label_line)
                
        # Generate raw data.yaml for each crop
        raw_yaml = {
            'path': str(crop_path.resolve()),
            'train': 'train/images',
            'val': 'valid/images',
            'nc': len(classes),
            'names': classes
        }
        with open(crop_path / "data.yaml", 'w', encoding='utf-8') as f:
            yaml.dump(raw_yaml, f, sort_keys=False)
            
    print("[OK] Synthetic sample datasets generated successfully!")
    return downloaded_paths



if __name__ == "__main__":
    import sys
    
    print("\nSelect Mode:")
    print("1. Download real datasets from Roboflow API")
    print("2. Run offline test using synthetic crop datasets (Local verification)")
    
    mode = "2"
    if sys.stdin.isatty():
        mode = input("Enter choice (1 or 2, default=2): ").strip() or "2"
        
    if mode == "1":
        api_key, dataset_configs = get_roboflow_credentials()
        paths = download_datasets(api_key, dataset_configs)
    else:
        paths = create_mock_crop_datasets()
        
    metadata = inspect_datasets(paths)
    merged_path, yaml_path = merge_datasets(metadata)
    verify_folder_structure(merged_path)

