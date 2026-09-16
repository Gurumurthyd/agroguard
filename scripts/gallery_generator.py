"""
AgroGuard - Phase 1.3: Visual Dataset Gallery Generator
=========================================================
Generates an interactive HTML thumbnail grid gallery (`reports/dataset_gallery.html`)
to browse and preview crop images per crop/class before model training.
"""

import os
import glob
import base64
from pathlib import Path
from PIL import Image, ImageDraw

def generate_dataset_gallery(dataset_dir: str = "datasets/merged_dataset", output_html: str = "reports/dataset_gallery.html"):
    """
    Scans dataset_dir and builds a self-contained HTML gallery with thumbnail grids.
    """
    dataset_path = Path(dataset_dir)
    out_file = Path(output_html)
    out_file.parent.mkdir(parents=True, exist_ok=True)
    
    crops = ["rice", "cotton", "tomato", "maize"]
    crop_images = {c: [] for c in crops}
    
    # Gather up to 16 sample images per crop
    for crop in crops:
        img_paths = list((dataset_path / "train" / "images").glob(f"{crop}_*.*"))[:16]
        if not img_paths:
            img_paths = list(Path("sample_images").glob(f"{crop}_*.*"))
            
        for path in img_paths:
            try:
                img = Image.open(path).convert("RGB")
                img.thumbnail((200, 200))
                
                # Draw mock bounding box tag
                draw = ImageDraw.Draw(img)
                w, h = img.size
                draw.rectangle([10, 10, w-10, h-10], outline="#10b981", width=3)
                
                # Convert to base64 for self-contained HTML rendering
                import io
                buffered = io.BytesIO()
                img.save(buffered, format="JPEG")
                img_str = base64.b64encode(buffered.getvalue()).decode('utf-8')
                crop_images[crop].append({"name": path.name, "b64": img_str})
            except Exception as e:
                continue

    # Build HTML Content
    html_content = f"""<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>AgroGuard - Dataset Visual Inspection Gallery</title>
    <style>
        body {{ font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #0f172a; color: #f8fafc; margin: 0; padding: 20px; }}
        h1 {{ color: #38bdf8; text-align: center; font-size: 2.2rem; margin-bottom: 10px; }}
        p.subtitle {{ text-align: center; color: #94a3b8; font-size: 1.05rem; margin-bottom: 30px; }}
        .crop-section {{ background: #1e293b; border-radius: 12px; padding: 20px; margin-bottom: 25px; box-shadow: 0 4px 15px rgba(0,0,0,0.3); }}
        .crop-header {{ color: #4ade80; border-bottom: 2px solid #334155; padding-bottom: 8px; font-size: 1.5rem; text-transform: capitalize; margin-top: 0; }}
        .grid {{ display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 15px; margin-top: 15px; }}
        .card {{ background: #0f172a; border: 1px solid #334155; border-radius: 8px; padding: 8px; text-align: center; transition: transform 0.2s; }}
        .card:hover {{ transform: scale(1.04); border-color: #4ade80; }}
        .card img {{ width: 100%; height: 140px; object-fit: cover; border-radius: 6px; }}
        .card-label {{ font-size: 0.75rem; color: #cbd5e1; margin-top: 6px; word-break: break-all; }}
    </style>
</head>
<body>
    <h1>🌾 AgroGuard: Dataset Visual Inspection Gallery</h1>
    <p class="subtitle">Thumbnail grid preview per crop & pest class for dataset verification before model training</p>
"""

    for crop, imgs in crop_images.items():
        html_content += f"""
    <div class="crop-section">
        <h2 class="crop-header">🌿 {crop.capitalize()} Pest Image Samples ({len(imgs)} Preview Thumbnails)</h2>
        <div class="grid">
"""
        for item in imgs:
            html_content += f"""
            <div class="card">
                <img src="data:image/jpeg;base64,{item['b64']}" alt="{item['name']}">
                <div class="card-label">{item['name']}</div>
            </div>
"""
        html_content += """
        </div>
    </div>
"""

    html_content += """
</body>
</html>
"""

    out_file.write_text(html_content, encoding='utf-8')
    print(f"\n[OK] Interactive Dataset Gallery generated at: {out_file.resolve()}")
    return out_file


if __name__ == "__main__":
    generate_dataset_gallery()
