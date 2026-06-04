# FaceScan — Backend (FastAPI)

Real-time face attribute analysis (age / gender / emotion / head pose) and
identity recognition.

- **DeepFace** → age, gender, emotion.
- **face_recognition** (dlib) → 128-d encodings, identity matching, landmarks,
  head-pose estimation.

## Requirements

- **Python 3.10 – 3.12** strongly recommended.
  > DeepFace pulls in TensorFlow and `face_recognition` needs `dlib`. As of this
  > writing neither ships prebuilt wheels for Python 3.13/3.14, so installs on
  > those versions try to compile from source and usually fail. If you only have
  > 3.13/3.14, create a 3.12 virtualenv (e.g. with `pyenv` or
  > `py -3.12 -m venv venv` on Windows).
- A C++ build toolchain + **CMake** (needed to build `dlib`):
  - **macOS:** `brew install cmake`
  - **Debian/Ubuntu:** `sudo apt-get install -y build-essential cmake libboost-all-dev`
  - **Windows:** Install [CMake](https://cmake.org/download/) and the
    *Visual Studio Build Tools* ("Desktop development with C++"). Or install a
    prebuilt dlib wheel matching your Python version before `pip install -r`.

## Setup

```bash
cd backend
python -m venv venv

# activate
source venv/bin/activate        # macOS / Linux
venv\Scripts\activate           # Windows (PowerShell: venv\Scripts\Activate.ps1)

pip install --upgrade pip
pip install -r requirements.txt

uvicorn main:app --reload --port 8000
```

API docs: http://localhost:8000/docs

### Recognition is optional

If `face_recognition`/`dlib` fails to install, the server **still runs**:
`/analyze` works for age/gender/emotion, and `/health` reports
`"recognition_available": false`. Registration endpoints return `503` until
dlib is available.

## Endpoints

| Method | Path               | Description                                   |
|--------|--------------------|-----------------------------------------------|
| GET    | `/health`          | Status + whether recognition is available     |
| POST   | `/warmup`          | Pre-load DeepFace models (first call is slow)  |
| POST   | `/analyze`         | Analyze a base64 frame → faces + attributes    |
| GET    | `/faces`           | List registered faces (no encodings)          |
| POST   | `/faces/register`  | Register a face `{ image_base64, name }`       |
| DELETE | `/faces/{id}`      | Remove a registered face                       |

### `POST /analyze`

```json
// request
{ "image_base64": "data:image/jpeg;base64,...." }

// response
{
  "faces": [
    {
      "box": { "x": 120, "y": 80, "w": 200, "h": 200 },
      "age": 27,
      "gender": { "label": "Man", "confidence": 94.2 },
      "emotion": { "dominant": "happy", "scores": { "happy": 87.3, "neutral": 8.1 } },
      "head_pose": { "horizontal": "center", "vertical": "center", "yaw": 0.02, "pitch": 0.7 },
      "landmarks": [[130, 95], [180, 95]],
      "recognized_as": { "id": "uuid", "name": "Alice", "distance": 0.31 }
    }
  ],
  "processing_ms": 245
}
```

## Notes

- The **first** `/analyze` (or `/warmup`) downloads model weights — expect a
  delay of tens of seconds. The frontend calls `/warmup` on startup.
- `enforce_detection=False` → no exception when a frame has no clear face; the
  response is just `{ "faces": [] }`.
- Registry persisted to `data/registered_faces.json` (auto-created as `[]`).
- Recognition tolerance is `0.5` (lower = stricter).
