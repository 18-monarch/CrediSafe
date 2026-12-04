# CrediSafe — Local Setup

## Requirements

- Node.js 20 LTS or newer
- Python 3.11 or 3.12
- Tesseract OCR installed and available in `PATH`
- A configured Supabase project for website sign-in and private account data

Check:

```powershell
node -v
npm -v
python --version
tesseract --version
```

## 1. Install the web app

```powershell
npm install
```

## 2. Install the vision service

```powershell
python -m venv .venv
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r vision_service\requirements.txt
```

## 3. Configure local environment

```powershell
Copy-Item .env.example .env.local
```

Edit `.env.local` with your actual Supabase project values and local vision-service configuration:

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLIC_PUBLISHABLE_KEY
NEXT_PUBLIC_SITE_URL=http://localhost:3000
VISION_SERVICE_URL=http://127.0.0.1:8000
VISION_API_KEY=YOUR_LOCAL_VISION_API_KEY
VISION_MAX_UPLOAD_MB=25
```

The website no longer starts with a local demo account or sample records. Configure Supabase and sign in to use profile, previously stored route-history and video-analysis features. New browser GPS route captures are session-only. Without Supabase configuration, private account features display an unavailable state.

## 4. Start both services

Terminal 1:

```powershell
.\.venv\Scripts\Activate.ps1
npm run dev:vision
```

Terminal 2:

```powershell
npm run dev:web
```

Open:

```text
http://localhost:3000
```

Vision health:

```text
http://127.0.0.1:8000/health
```

## Video analysis

Open `/app/vision`, select one of your saved vehicles, optionally capture an actual browser GPS route in the current page session, upload a short video and run analysis.

Best plate results require a close, stable, well-lit vehicle view. General road footage can still produce vehicle, person, phone-object and traffic-light observations. Findings remain reviewable and do not automatically alter a driving score or rewards.

Helmet analysis requires a dedicated compatible model configured with `VISION_HELMET_MODEL_PATH`.

## Supabase schema

For an existing project, review the files in `supabase/migrations` and verify the deployed migration history before applying anything. Do not assume a GitHub merge has changed the live database. Earlier migrations contain historical placeholder reward rows and a legacy XP-writing trip RPC; this website build does not read the placeholder catalogue or call those simulation/reward APIs. Browser GPS capture is in-session only until a dedicated safe storage contract is deployed.
