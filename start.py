import subprocess
import sys
import os
import time

# Ensure UTF-8 output encoding if possible
if sys.platform == "win32":
    try:
        sys.stdout.reconfigure(encoding='utf-8')
        sys.stderr.reconfigure(encoding='utf-8')
    except Exception:
        pass

def start_services():
    root_dir = os.path.dirname(os.path.abspath(__file__))
    frontend_dir = os.path.join(root_dir, "frontend")

    print("\n" + "=" * 55)
    print("AgroGuard Single-Command Full Stack Launcher")
    print("=" * 55)
    print("[1/2] Launching FastAPI Backend (http://127.0.0.1:8000)...")
    
    backend_proc = subprocess.Popen(
        [sys.executable, "-m", "uvicorn", "backend.main:app", "--host", "127.0.0.1", "--port", "8000", "--reload"],
        cwd=root_dir
    )

    print("[2/2] Launching Vite React Frontend (http://localhost:5173)...")
    frontend_proc = subprocess.Popen(
        "npm run dev",
        cwd=frontend_dir,
        shell=True
    )

    print("\n" + "=" * 55)
    print("AgroGuard Web App is active!")
    print("  * Frontend Web UI:  http://localhost:5173/")
    print("  * FastAPI Docs:     http://127.0.0.1:8000/docs")
    print("=" * 55)
    print("Press Ctrl+C to stop both backend and frontend servers.\n")

    try:
        while True:
            time.sleep(1)
            if backend_proc.poll() is not None:
                print("\n[!] Backend server stopped.")
                break
            if frontend_proc.poll() is not None:
                print("\n[!] Frontend server stopped.")
                break
    except KeyboardInterrupt:
        print("\nStopping AgroGuard servers...")
    finally:
        for proc in (backend_proc, frontend_proc):
            if proc and proc.poll() is None:
                try:
                    proc.terminate()
                except Exception:
                    pass
        print("Services shut down successfully.")

if __name__ == "__main__":
    start_services()
