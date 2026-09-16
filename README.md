# AgroGuard: Real Pest Detection Workflow

AgroGuard is a FastAPI and React application for detecting pests in rice, cotton, tomato, and maize images. The application reports a prediction only when a genuine YOLO model has been trained and installed.

## Important: real data is required

The old files under `datasets/` are uniform white UI placeholders. They are not pest photographs and cannot be used to train, evaluate, or claim model accuracy.

Use a real object-detection dataset instead. It must contain crop/pest photos and matching YOLO text labels (`class_id x_center y_center width height`). Put it at:

```text
datasets/merged_dataset/
  data.yaml
  train/images/   train/labels/
  valid/images/   valid/labels/
  test/images/    test/labels/    # optional
```

The class names in `data.yaml` must match the pesticide recommendation keys if you want the matching advisory card to be shown.

## Training on Google Colab GPU

Open [agroguard_colab_pipeline.ipynb](agroguard_colab_pipeline.ipynb) in Colab with a GPU runtime. It will:

1. upload the project and your real YOLOv8 dataset export;
2. validate every image and label;
3. train `yolov8n.pt` for 50 epochs;
4. evaluate the saved `best.pt` model on the held-out test split (or validation split);
5. write measured mAP, precision, recall, curves, and per-class AP to `reports/training_metrics.json`;
6. export and benchmark an ONNX INT8 model with values measured on the machine running the script.

To run locally (CPU training will be much slower):

```powershell
python scripts/dataset_validator.py datasets/merged_dataset/data.yaml
python scripts/train_evaluator.py --data datasets/merged_dataset/data.yaml --epochs 50
python scripts/optimizer.py --weights runs/detect/agroguard_real/weights/best.pt
```

The validator rejects corrupted, blank, and malformed data. The training script intentionally stops if validation fails.

## Downloading source data

If you use Roboflow, set a personal API key and run the interactive importer:

```powershell
$env:ROBOFLOW_API_KEY = "your_key"
python scripts/dataset_assembler.py --api
```

Do not commit an API key. The `--demo-placeholders` option is only for interface prototypes and is rejected by the training validator.

## Run the application

After copying the trained `best.pt` file to `runs/detect/agroguard_real/weights/best.pt` (or `models/agroguard_best.pt`), start the services:

```powershell
python -m uvicorn backend.main:app --port 8000
cd frontend
npm run dev
```

Open `http://127.0.0.1:5173`. Before training, the app clearly reports that no trained model or measured analytics are available; it does not generate invented detections or accuracy values.
