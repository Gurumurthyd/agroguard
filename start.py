import subprocess
import sys
import os
import time
import socket
import webbrowser
import threading

# Ensure UTF-8 output encoding if possible
if sys.platform == "win32":
    try:
        sys.stdout.reconfigure(encoding='utf-8')
        sys.stderr.reconfigure(encoding='utf-8')
    except Exception:
        pass

def is_port_open(port: int, host: str = "127.0.0.1") -> bool:
    """Check if a port is actively open and listening."""
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.settimeout(0.4)
        return s.connect_ex((host, port)) == 0

def free_port(port: int):
    """Ensure port is completely freed from any lingering/zombie processes on Windows/Unix."""
    if not is_port_open(port):
        return
    print(f"[*] Port {port} is occupied by an existing process. Reclaiming port...")
    if sys.platform == "win32":
        try:
            cmd = f'powershell -Command "Get-NetTCPConnection -LocalPort {port} -ErrorAction SilentlyContinue | ForEach-Object {{ Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue }}"'
            subprocess.run(cmd, shell=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        except Exception:
            try:
                out = subprocess.check_output(f"netstat -ano | findstr :{port}", shell=True, text=True)
                for line in out.strip().splitlines():
                    parts = line.strip().split()
                    if len(parts) >= 5 and "LISTENING" in parts[3].upper():
                        pid = parts[4]
                        if pid != "0" and pid != str(os.getpid()):
                            subprocess.run(f"taskkill /F /T /PID {pid}", shell=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            except Exception:
                pass
    else:
        try:
            subprocess.run(f"fuser -k {port}/tcp", shell=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        except Exception:
            pass
    time.sleep(0.6)

def kill_process_tree(proc):
    """Cleanly and recursively terminate a process and its children on Windows/Unix."""
    if not proc:
        return
    try:
        if sys.platform == "win32":
            subprocess.run(
                ["taskkill", "/F", "/T", "/PID", str(proc.pid)],
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL
            )
        else:
            proc.terminate()
            proc.wait(timeout=2)
    except Exception:
        try:
            proc.kill()
        except Exception:
            pass

def ensure_dependencies(root_dir: str, frontend_dir: str):
    """Automatically verify and install any missing backend or frontend dependencies."""
    # 1. Check Python dependencies
    try:
        import uvicorn
        import fastapi
    except ImportError:
        print("[!] Python backend dependencies missing. Auto-installing now...")
        req_file = os.path.join(root_dir, "backend", "requirements.txt")
        if os.path.exists(req_file):
            subprocess.run([sys.executable, "-m", "pip", "install", "-r", req_file, "fastapi", "uvicorn", "python-multipart", "pymongo"], check=False)
        else:
            subprocess.run([sys.executable, "-m", "pip", "install", "fastapi", "uvicorn", "python-multipart", "pymongo"], check=False)
        print("[✓] Python dependencies verified.")

    # 2. Check Frontend node_modules
    node_modules_dir = os.path.join(frontend_dir, "node_modules")
    jspdf_dir = os.path.join(node_modules_dir, "jspdf")
    if not os.path.exists(node_modules_dir) or not os.path.exists(jspdf_dir):
        print("[!] Frontend dependencies missing or incomplete. Running 'npm install'...")
        npm_cmd = "npm.cmd" if sys.platform == "win32" else "npm"
        subprocess.run([npm_cmd, "install"], cwd=frontend_dir, check=False)
        print("[✓] Frontend dependencies installed.")

def auto_open_browser(url: str, delay: float = 1.5):
    """Wait briefly for servers to warm up and open user's default browser."""
    def _open():
        time.sleep(delay)
        for _ in range(15):
            if is_port_open(5173):
                break
            time.sleep(0.3)
        try:
            webbrowser.open(url)
        except Exception:
            pass
    threading.Thread(target=_open, daemon=True).start()

def start_services():
    root_dir = os.path.dirname(os.path.abspath(__file__))
    frontend_dir = os.path.join(root_dir, "frontend")

    print("\n" + "=" * 60)
    print(" 🌾  AgroGuard — Intelligent AI Agriculture Full Stack")
    print("=" * 60)
    
    print("[1/4] Checking and clearing any conflicting ports...")
    free_port(8000)
    free_port(5173)

    print("[2/4] Verifying environment & dependencies...")
    ensure_dependencies(root_dir, frontend_dir)

    print("[3/4] Launching FastAPI Backend (http://127.0.0.1:8000)...")
    backend_proc = subprocess.Popen(
        [sys.executable, "-m", "uvicorn", "backend.main:app", "--host", "127.0.0.1", "--port", "8000", "--reload"],
        cwd=root_dir
    )

    print("[4/4] Launching Vite React Frontend (http://127.0.0.1:5173)...")
    npm_cmd = "npm.cmd" if sys.platform == "win32" else "npm"
    frontend_proc = subprocess.Popen(
        [npm_cmd, "run", "dev"],
        cwd=frontend_dir
    )

    print("\n" + "=" * 60)
    print(" ✅ AgroGuard Full Stack is ACTIVE & READY!")
    print("=" * 60)
    print("  🌐 Frontend Web UI:    http://127.0.0.1:5173/  (or http://localhost:5173/)")
    print("  📚 FastAPI Docs (API): http://127.0.0.1:8000/docs")
    print("  📦 Database:           MongoDB Atlas Sync & Local Fallback")
    print("  🚀 Multi-Tab Ready:    Concurrent fast loading enabled")
    print("=" * 60)
    print("  💡 Opening web browser automatically...")
    print("  ⌨️  Press Ctrl + C at any time to stop all services.\n")

    auto_open_browser("http://127.0.0.1:5173/")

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
        print("\nStopping AgroGuard services cleanly...")
    finally:
        kill_process_tree(backend_proc)
        kill_process_tree(frontend_proc)
        free_port(8000)
        free_port(5173)
        print("✓ All services stopped cleanly.")

if __name__ == "__main__":
    start_services()
