# ▶ How to Run FACESCAN

You need **two terminals** open at the same time — one for the backend, one for
the frontend. Start the backend first.

> ⚠️ **Python version:** the backend needs **Python 3.10 – 3.12**. Your default
> `python` is 3.14, which can't build DeepFace/dlib. Use `py -3.12` (install
> Python 3.12 from python.org first if you don't have it).

---

## Terminal 1 — Backend (FastAPI · port 8000)

### Windows (PowerShell)

```powershell
cd "C:\Users\hp\Desktop\AI ML\5-project-face-recognition\backend"

py -3.12 -m venv venv              # first time only
venv\Scripts\Activate.ps1          # activate the venv (run each new terminal)

pip install --upgrade pip          # first time only
pip install -r requirements.txt    # first time only (slow — builds dlib)

uvicorn main:app --reload --port 8000
```

### macOS / Linux

```bash
cd backend

python3.12 -m venv venv            # first time only
source venv/bin/activate           # activate the venv (run each new terminal)

pip install --upgrade pip          # first time only
pip install -r requirements.txt    # first time only

uvicorn main:app --reload --port 8000
```

✅ Backend is up when you see `Uvicorn running on http://127.0.0.1:8000`.
Check it: open http://localhost:8000/health — should say `"status": "ok"`.

> If `Activate.ps1` is blocked on Windows, run once:
> `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`

---

## Terminal 2 — Frontend (Vite + React · port 5173)

```powershell
cd "C:\Users\hp\Desktop\AI ML\5-project-face-recognition\frontend"

npm install        # first time only (already done)
npm run dev
```

✅ Open **http://localhost:5173** and allow camera access when prompted.

---

## TL;DR — already set up? Just start both

**Terminal 1 (backend):**
```powershell
cd "C:\Users\hp\Desktop\AI ML\5-project-face-recognition\backend"; venv\Scripts\Activate.ps1; uvicorn main:app --reload --port 8000
```

**Terminal 2 (frontend):**
```powershell
cd "C:\Users\hp\Desktop\AI ML\5-project-face-recognition\frontend"; npm run dev
```

Then go to **http://localhost:5173**.

---

## Notes

- **First scan is slow.** DeepFace downloads model weights on the first request;
  the app shows a "Warming up models…" toast, then "Models ready". Wait for it.
- The frontend talks to the backend through Vite's proxy (`/api` → `:8000`), so
  both must be running. If the header shows **"Backend offline"**, start Terminal 1.
- **Recognition (Register Face)** only works if `dlib`/`face_recognition`
  installed successfully. If not, age/gender/emotion still work and the
  **Register Face** button is disabled. `/health` reports `recognition_available`.
- Stop either server with **Ctrl + C** in its terminal.

## Build for production (optional)

```powershell
cd "C:\Users\hp\Desktop\AI ML\5-project-face-recognition\frontend"
npm run build      # outputs to frontend/dist
npm run preview    # serve the built app locally
```
