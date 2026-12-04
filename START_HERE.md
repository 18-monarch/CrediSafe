# CrediSafe — Local Setup

## Requirements

- Node.js 20 LTS or newer
- A configured Supabase project for website sign-in and private account data

Check:

```powershell
node -v
npm -v
```

## 1. Install the web app

```powershell
npm install
```

## 2. Configure local environment

```powershell
Copy-Item .env.example .env.local
```

Edit `.env.local` with your actual Supabase project values:

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLIC_PUBLISHABLE_KEY
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

The website no longer starts with a local demo account or sample records. Configure Supabase and sign in to use profile, previously stored route-history and account features. New browser GPS route captures are session-only. Without Supabase configuration, private account features display an unavailable state.

## 3. Start the website

```powershell
npm run dev:web
```

Open:

```text
http://localhost:3000
```

## Supabase schema

For an existing project, review the files in `supabase/migrations` and verify the deployed migration history before applying anything. Do not assume a GitHub merge has changed the live database. Earlier migrations contain historical placeholder reward rows, video-analysis tables and a legacy XP-writing trip RPC. The current website does not query the old reward or video-analysis tables and does not expose their APIs. This code cleanup preserves database history and previously stored records; it does not run destructive SQL. Browser GPS capture is in-session only until a dedicated safe storage contract is deployed.
