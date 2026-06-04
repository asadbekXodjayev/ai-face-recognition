# FACESCAN — Real-time Face Analysis & Recognition

A full-stack biometric terminal: grant webcam access and the app continuously
analyzes your face for **gender**, **mood/emotion**, **approximate age**,
**head pose**, and **landmarks** — and can **recognize** people you've enrolled.

- **Frontend:** React 18 + Vite + TypeScript + Tailwind v3 + shadcn-style UI +
  Zustand + Framer Motion + react-i18next. Dark cyberpunk / biometric aesthetic.
- **Backend:** FastAPI + DeepFace (age/gender/emotion) + face_recognition
  (identity, landmarks, head pose) + OpenCV.
- **Languages:** English (default), Русский, Oʻzbekcha — switch live in the header.

```
project-root/
├── frontend/   # React + Vite app  (port 5173)
├── backend/    # FastAPI service   (port 8000)
└── README.md
```

---

## Prerequisites

| Tool        | Version            | Notes                                            |
|-------------|--------------------|--------------------------------------------------|
| Node.js     | 18+                | for the frontend                                 |
| Python      | **3.10 – 3.12**    | DeepFace/TensorFlow + dlib lack 3.13/3.14 wheels |
| CMake + C++ | latest             | required to build `dlib` (for `face_recognition`)|

**Install CMake / build tools:**
- macOS: `brew install cmake`
- Ubuntu/Debian: `sudo apt-get install -y build-essential cmake libboost-all-dev`
- Windows: install [CMake](https://cmake.org/download/) **and** the Visual Studio
  "Desktop development with C++" build tools (or a prebuilt `dlib` wheel for your
  Python version).

> The backend is resilient: if `dlib`/`face_recognition` can't be installed,
> analysis (age/gender/emotion) still works — only **enrollment & recognition**
> are disabled, and the UI reflects this automatically.

---

## 1) Backend

```bash
cd backend
python -m venv venv

source venv/bin/activate          # macOS / Linux
venv\Scripts\Activate.ps1         # Windows PowerShell

pip install --upgrade pip
pip install -r requirements.txt

uvicorn main:app --reload --port 8000
```

- API docs: http://localhost:8000/docs
- Health:   http://localhost:8000/health
- The **first** analysis downloads model weights (slow, tens of seconds). The
  frontend calls `/warmup` on startup to trigger this early.

## 2) Frontend

```bash
cd frontend
npm install
npm run dev        # http://localhost:5173
```

Vite proxies `/api/*` → `http://localhost:8000` (see `vite.config.ts`), so no
CORS juggling in dev. Open the app, allow camera access, and you're live.

---

## How it works

1. `useAnalysis` grabs a webcam frame every **800 ms** (it skips a tick if the
   previous request is still in flight — no request pileups) and POSTs the
   base64 JPEG to `/analyze`.
2. The backend decodes the image, runs **DeepFace** for age/gender/emotion and
   **face_recognition** for identity + landmarks + a head-pose estimate, then
   returns one entry per detected face.
3. A `<canvas>` overlay draws glowing, pulsing bounding boxes, corner ticks, and
   landmark points; panels animate the numbers and emotion bars.
4. **Register Face** captures the current frame, sends it to `/faces/register`
   with a name, and the encoding is stored in `backend/data/registered_faces.json`.
   Matching uses `face_recognition` with tolerance `0.5`.

## API summary

| Method | Path               | Purpose                                  |
|--------|--------------------|------------------------------------------|
| GET    | `/health`          | status + recognition availability        |
| POST   | `/warmup`          | preload DeepFace models                   |
| POST   | `/analyze`         | analyze a base64 frame                    |
| GET    | `/faces`           | list enrolled profiles                    |
| POST   | `/faces/register`  | enroll `{ image_base64, name }`           |
| DELETE | `/faces/{id}`      | remove a profile                          |

See [`backend/README.md`](backend/README.md) for full request/response shapes.

## Localization

All UI strings live in `frontend/src/i18n/locales/{en,ru,uz}.json` with an
identical key shape. The supported-language list and default live in
`frontend/src/i18n/config.ts`. English is the fallback. Backend enum values
(emotion / gender / pose) are translated via helpers in `frontend/src/lib/labels.ts`.

## Troubleshooting

- **`dlib` fails to build** → ensure CMake + a C++ compiler are installed, and
  you're on Python ≤ 3.12. Recognition is optional; analysis still runs without it.
- **First scan hangs** → DeepFace is downloading weights. Wait for the "Models
  ready" toast.
- **Camera black / denied** → allow camera permission for `localhost:5173` and
  reload. Only one app can hold the webcam at a time.
"# ai-face-recognition" 
