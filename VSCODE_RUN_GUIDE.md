# 🚀 How to Run AgroGuard in VS Code (Step-by-Step Guide)

Follow these exact steps to launch the **FastAPI Backend**, **MongoDB Atlas Sync**, and **React Frontend Web App** in VS Code.

---

## 📌 Prerequisites Check
Ensure your `.env` file in the project root contains your MongoDB Atlas connection string:
```env
MONGO_URI=mongodb+srv://<username>:<password>@cluster0.example.mongodb.net/
MONGO_DB_NAME=agroguard_db
```

---

## ⚡ Single Command Run (Recommended)
Simply open the terminal in the root directory and run **any** of these single commands:

```powershell
python start.py
```
*or using npm:*
```powershell
npm start
```
*or using Windows batch file:*
```cmd
start.bat
```
*or using PowerShell script:*
```powershell
.\start.ps1
```

---

## 🐍 Manual Steps (Separate Terminals)

If you prefer starting the backend and frontend in separate terminals:

### Terminal 1 (Backend)
```powershell
python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000 --reload
```

### Terminal 2 (Frontend)
```powershell
cd frontend
npm run dev
```

**Expected Output:**
```
  VITE v5.4.21  ready in 350 ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: use --host to expose
```

---

## 🌐 Step 4: Open in Web Browser
Open your browser (Chrome, Edge, or Brave) and visit:
👉 **[http://localhost:5173/](http://localhost:5173/)**

- **Farmer Login / Register**: Create your farmer profile (saved directly in MongoDB Atlas).
- **AI Pest Detection**: Upload crop leaf images for instant YOLO bounding box overlays and ICAR pesticide advisory.
- **Model Reports**: View live mAP trajectories, loss convergence curves, and ONNX benchmarks.

---

## 📊 Optional Step 5: Run Streamlit UI (Alternative Dashboard)
If you also want to launch the Streamlit Python interface, open a **3rd Terminal Tab** and run:

```powershell
streamlit run app.py
```
👉 Access Streamlit at: **[http://localhost:8501](http://localhost:8501)**
