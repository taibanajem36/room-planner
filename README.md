# Room Redesign Planner — Complete Local App

This folder combines the interactive room-detail form, local sample illustrations, a read-only sample-plan route, and a Flask backend for optional Groq-powered design suggestions. It is a local classroom prototype, not a production service.

## What the app does

- The interactive home page lets users enter room type, estimated dimensions and confidence, walls, floor, windows, lighting, existing furniture, items to keep, liked and avoided styles, household needs, rental restrictions, region/currency, and a budget with a 5–10% reserve.
- Users can preview up to three JPEG, PNG, or WebP room images (4 MB each). Images stay in browser memory until a user consents to send them to Groq for design suggestions.
- `GET /sample` opens the fictional read-only sample plan. It needs no API key.
- `POST /api/design` sends the entered room details and, when selected and consented to, image data to Groq. The server reads `GROQ_API_KEY` from its environment, uses `qwen/qwen3.8-27b`, a 25-second provider timeout, and no retries.
- The backend validates request fields, image types and signatures, output shape, palette colors, and uncertainty. Provider errors are replaced with clear recovery messages. A malformed or late result is not applied.
- No request, room detail, API key, or uploaded photo is saved by this app. Images are never written to disk. Groq receives details/photos only after consent; review the provider's current privacy and retention terms before sending anything sensitive.
- Flask injects the fictional `window.DESIGN_DATA` into the served `app.js`; `index.html` links only to the local stylesheet and app script. `sample_data.py` is the source for that fictional starter data.
- The app includes a small IKEA Bahrain catalog snapshot with official product links and BHD prices, checked on 2026-12-13. Prices and stock can change. Recommendations are curated style matches, not AI-invented product claims, and are excluded from the selected budget until users choose to include them. Fit and clearance must be measured and confirmed by the user.
- Sample concepts use retailer room references. AI concepts receive local SVG palette illustrations. These are visual drafts, not photorealistic or measured room renders; Groq returns text and palette data only.
- All user/model text is rendered as text. AI-generated design notes remain suggestions and must be reviewed; the app does not verify room measurements, furniture fit, clearances, doors/windows, structural or electrical conditions.

## Requirements

- Python 3.10 or later
- A Groq API key for live AI suggestions. The sample plan and app server work without a key.

## Run on Windows PowerShell

```powershell
cd "C:\Users\tnajem\OneDrive - Ministry of Industry and Commerce\Documents\Cuspide Projects\Workplace_Request_Tracker\Room Redesign Planner - Complete App"
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
# Copy .env.example to .env if needed. Add provider keys only for features you use.
python server.py
```

Open the interactive app at `http://127.0.0.1:8000` or the sample plan at `http://127.0.0.1:8000/sample`. Stop the server with Ctrl+C. The app loads `.env` from this folder; the process environment takes precedence. Keep `.env` private and do not put a real key in `.env.example`, HTML, JavaScript, screenshots, or shared prompts. The `.env.example` file is a blank template.

If PowerShell blocks activation, use the venv interpreter directly:

```powershell
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
# Copy .env.example to .env if needed. Add provider keys only for features you use.
.\.venv\Scripts\python.exe server.py
```

## Run on macOS Terminal

```sh
cd "/path/to/Room Redesign Planner - Complete App"
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
# Add provider keys to .env for the features you use, then run:
python server.py
```

Open `http://127.0.0.1:8000` or `http://127.0.0.1:8000/sample`. Stop with Ctrl+C.

The `.env.example` file is a blank reference template; the app reads `.env` from this folder.

## Test

With dependencies installed and the project virtual environment active:

```powershell
python -m unittest -v
```

```sh
python3 -m unittest -v
```

Expected: all tests pass, including mocked Groq success, timeout and rate-limit errors, invalid model JSON, prompt-injection input, image consent/type validation, and local host/origin checks. Tests do not make a live Groq call.

## Limitations

- The backend binds to loopback (`127.0.0.1`) and accepts local hosts only. It has no accounts, authentication, database, saved uploads, email, checkout, or deployment setup.
- Checking the consent box sends the room fields and selected photo data to Groq. The app itself does not store them, but the AI provider handles the request; do not send sensitive or identifying content.
- There is no live integration test unless a user deliberately runs the server with a valid key and requests AI suggestions. The live model may still return poor or incorrect suggestions; review them.
- Sample room details, dimensions, and budget are fictional. The SVGs are original local illustrations, not photos. AI outputs are not professional interior, structural, electrical, installation, or safety advice.
- Add recommendations only after providing an authorized product catalog with verified product descriptions, dimensions, prices, and currency. Never treat generated product information as catalog data.
