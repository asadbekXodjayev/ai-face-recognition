# FaceScan — Deployment Guide (DESCRIPTION.md)

Real-time face analysis web app: **age / gender / emotion detection + face
recognition** from the browser camera.

| Part     | Tech                                        | Port |
|----------|---------------------------------------------|------|
| Backend  | Python · FastAPI · DeepFace · face_recognition · PyTorch | 8000 |
| Frontend | React 18 · Vite · TypeScript · Tailwind     | 80/443 (built static files) |

The frontend sends webcam frames to the backend at `/api/...`; the backend
answers with face boxes, attributes, and identities. Registered faces are
persisted in `backend/data/registered_faces.json` (a simple JSON file — no
database needed).

---

## 1. What must be installed on the server

### System requirements

- **OS:** Ubuntu 22.04 / 24.04 (or any Linux; Windows Server also works)
- **CPU:** 2+ cores recommended (analysis is CPU-bound; GPU optional)
- **RAM:** **4 GB minimum, 8 GB recommended** (TensorFlow + PyTorch + DeepFace models)
- **Disk:** ~10 GB free (Python packages ≈ 4–5 GB + model weights ≈ 1 GB)

### Software (install in this order)

| # | Software | Version | Why |
|---|----------|---------|-----|
| 1 | **Python** | **3.10 – 3.12** (⚠️ NOT 3.13/3.14 — TensorFlow/dlib won't install) | runs the backend |
| 2 | **pip + venv** | bundled with Python | dependency management |
| 3 | **build tools** (`build-essential`, `cmake`) | latest | required to compile **dlib** (used by `face_recognition`) |
| 4 | **Node.js** | 20 LTS or newer | only needed to **build** the frontend (`npm run build`) — can also be built on your PC and only `dist/` uploaded |
| 5 | **nginx** | latest | serves the frontend and proxies `/api` to the backend |
| 6 | **git** (optional) | latest | to pull the project onto the server |

#### Ubuntu — one-shot install of all prerequisites

```bash
sudo apt update
sudo apt install -y python3.12 python3.12-venv python3-pip \
                    build-essential cmake \
                    nginx git curl

# Node.js 20 (only if you build the frontend on the server)
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
```

> **Note on `face_recognition`/dlib:** compiling dlib needs `cmake` + a C++
> compiler and takes several minutes. If it fails, the app still works —
> age/gender/emotion analysis runs fine and only the **Register Face**
> (recognition) feature is disabled. `/health` reports `recognition_available`.

---

## 2. Backend — install & run (do this FIRST)

```bash
# 1. Put the project on the server (e.g. /opt/facescan)
sudo mkdir -p /opt/facescan && sudo chown $USER /opt/facescan
# copy the project there (git clone / scp / rsync), then:
cd /opt/facescan/backend

# 2. Create a virtual environment with Python 3.12
python3.12 -m venv venv
source venv/bin/activate

# 3. Install dependencies (SLOW the first time: big downloads + dlib compile)
pip install --upgrade pip
pip install -r requirements.txt

# 4. Test-run it
uvicorn main:app --host 0.0.0.0 --port 8000
```

✅ Verify: `curl http://localhost:8000/health` → `{"status":"ok", ...}`
Interactive API docs: `http://<server-ip>:8000/docs`

> **First request is slow:** DeepFace downloads model weights (~1 GB) into
> `~/.deepface/` on the first `/analyze` or `/warmup` call. Call
> `curl -X POST http://localhost:8000/warmup` once after deploying to
> pre-download them.

### Run permanently with systemd

Create `/etc/systemd/system/facescan.service`:

```ini
[Unit]
Description=FaceScan FastAPI backend
After=network.target

[Service]
User=www-data
WorkingDirectory=/opt/facescan/backend
ExecStart=/opt/facescan/backend/venv/bin/uvicorn main:app --host 127.0.0.1 --port 8000
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
```

```bash
sudo chown -R www-data:www-data /opt/facescan/backend/data   # registry write access
sudo systemctl daemon-reload
sudo systemctl enable --now facescan
sudo systemctl status facescan        # should be "active (running)"
```

> Don't use `--reload` in production — that flag is for development only.

---

## 3. Frontend — build & serve

The frontend is a static site after building. Build it (on the server or on
your PC) and let nginx serve the `dist/` folder.

```bash
cd /opt/facescan/frontend
npm install
npm run build          # outputs static files to frontend/dist
```

### nginx site config — `/etc/nginx/sites-available/facescan`

```nginx
server {
    listen 80;
    server_name your-domain.com;          # or server IP

    # Frontend (built static files)
    root /opt/facescan/frontend/dist;
    index index.html;
    location / {
        try_files $uri /index.html;       # SPA fallback
    }

    # API proxy: /api/... -> FastAPI on :8000 (strips the /api prefix,
    # same as the Vite dev proxy)
    location /api/ {
        proxy_pass http://127.0.0.1:8000/;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        client_max_body_size 10M;         # webcam frames are POSTed as images
    }
}
```

```bash
sudo ln -s /etc/nginx/sites-available/facescan /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
```

### ⚠️ HTTPS is required for the camera

Browsers only allow webcam access on `https://` (or `localhost`). On a real
domain, add a free certificate:

```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d your-domain.com
```

### ⚠️ CORS — update before deploying

`backend/main.py` only allows `http://localhost:5173`. Add your production
origin to the `allow_origins` list:

```python
allow_origins=[
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "https://your-domain.com",   # <-- add this
],
```

(If nginx serves frontend and API from the same domain as above, requests are
same-origin and CORS is not hit — but add it anyway for safety.)

---

## 4. Exact commands — quick reference

### First-time server setup (Ubuntu)

```bash
# prerequisites
sudo apt update && sudo apt install -y python3.12 python3.12-venv \
    build-essential cmake nginx git curl
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash - && sudo apt install -y nodejs

# backend
cd /opt/facescan/backend
python3.12 -m venv venv
source venv/bin/activate
pip install --upgrade pip && pip install -r requirements.txt

# frontend
cd /opt/facescan/frontend
npm install && npm run build

# services
sudo systemctl enable --now facescan      # backend (after creating the unit file)
sudo systemctl reload nginx               # frontend + /api proxy
curl -X POST http://localhost:8000/warmup # pre-download model weights
```

### Start manually (no systemd)

```bash
# Terminal 1 — backend (ALWAYS START FIRST)
cd /opt/facescan/backend && source venv/bin/activate
uvicorn main:app --host 0.0.0.0 --port 8000

# Terminal 2 — frontend preview (testing only; use nginx in production)
cd /opt/facescan/frontend && npm run preview
```

### Run locally for development (Windows)

```powershell
# Terminal 1 — backend
cd backend; venv\Scripts\Activate.ps1
uvicorn main:app --reload --port 8000
#  └─ if the ML stack isn't installed (Python 3.13/3.14), use the mock:
#     uvicorn mock_main:app --reload --port 8000

# Terminal 2 — frontend
cd frontend; npm run dev      # open http://localhost:5173
```

---

## 5. Checklist & troubleshooting

| Check | Command / expectation |
|-------|-----------------------|
| Backend alive | `curl http://localhost:8000/health` → `"status":"ok"` |
| Recognition working | `/health` → `"recognition_available": true` |
| Models downloaded | `curl -X POST http://localhost:8000/warmup` → wait, then fast responses |
| Frontend reachable | open `https://your-domain.com`, allow the camera |
| "Backend offline" badge in header | backend not running or nginx `/api/` proxy wrong |
| Camera blocked | site must be served over **HTTPS** (or localhost) |
| `pip install` fails on dlib | install `cmake` + `build-essential`; or remove `face-recognition` from requirements — only Register Face is lost |
| `pip install` fails on TensorFlow | Python is too new — must be **3.10–3.12** |
| Registered faces lost after redeploy | back up `backend/data/registered_faces.json` |
