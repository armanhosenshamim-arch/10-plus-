# Real Photo Management System — Setup & Free Deployment Guide

## Architecture Overview

```text
Admin Website (/admin)
  -> Authenticated Upload / Enable / Disable / Delete
  -> Photo Storage (Local Disk or Cloudinary Free Tier)
  -> SQLite Photo Database (data/photos.db)
  -> Reusable Game Photo Service API (/api/photos/* & /api/partner/generate)
  -> Random Opposite-Gender Active Photo -> Online Game (Life Partner Choose)
```

- **Local Game (`Party Guess / Elimination`)** remains 100% offline inside the app/APK and never requires the backend.
- **Online Game (`Life Partner Choose`)** requests only a single random `ACTIVE` photo from the opposite gender pool (`MALE` player -> `FEMALE` pool; `FEMALE` player -> `MALE` pool) and never receives the full photo database or any admin credentials.
- **Separate Admin Website (`/admin`)** is built as a separate HTML entry (`admin.html`) behind server-verified login authentication.

---

## 1. Running Locally (Game + Admin Website)

Requirements: **Node.js 22+** (uses Node's built-in `node:sqlite`, zero extra database server needed).

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and set your secrets:
   ```bash
   cp .env.example .env
   ```
   Set at minimum:
   - `GEMINI_API_KEY` (for generating fictional partner profile text attributes)
   - `ADMIN_USERNAME` and `ADMIN_PASSWORD` (if left blank locally, visiting `/admin` displays a one-time **Initial Admin Setup** form to claim the admin password)
3. Start the server (runs both the Game App and Admin Website on port 3000):
   ```bash
   npm run dev
   ```
4. Open:
   - **Game App**: `http://localhost:3000/`
   - **Admin Photo Panel**: `http://localhost:3000/admin`

---

## 2. Environment Variables

| Variable | Required? | Purpose |
| --- | --- | --- |
| `GEMINI_API_KEY` | Required for Online Game profiles | Generates fictional partner names and traits on the server (never used for AI faces). |
| `ADMIN_USERNAME` | Recommended | Administrator login username (defaults to `admin` if `ADMIN_PASSWORD` is set). |
| `ADMIN_PASSWORD` | Recommended for production | Administrator password checked server-side. Overrides first-run setup when set. |
| `ADMIN_SESSION_SECRET` | Optional | Secret used to sign Admin Bearer tokens (`crypto.randomBytes(32)` fallback if omitted). |
| `DATA_DIR` | Optional | Directory where SQLite `photos.db` and local uploaded images are stored (defaults to `./data`). |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Optional (Free Tier Cloud Storage) | Stores uploaded images on Cloudinary free tier instead of local container disk (recommended on ephemeral free hosts). |
| `CORS_ALLOWED_ORIGIN` | Optional (safe same-origin & local dev fallback when empty) | Comma-separated allowed origins (or `*` for mobile WebViews) when an APK runs on a different origin from the backend. |
| `ADMIN_ALLOWED_ORIGIN` | Optional (safe same-origin & local dev fallback when empty) | Explicit allowed origin if hosting Admin UI separately (wildcard `*` is always blocked on `/api/admin/*`). |
| `VITE_API_BASE_URL` | Optional (defaults to current website origin when empty) | Public `https://` backend URL only needed when compiling a standalone Android/Capacitor APK hosted off-origin. Never put secrets here. |
| `VITE_ADMOB_ANDROID_APP_ID` | Optional (Android AdMob build only) | Your Google AdMob Android App ID when packaging the Android APK with the AdMob SDK. Leave unset in browser/dev preview. |
| `VITE_ADMOB_REWARDED_AD_UNIT_ID` | Optional (Android AdMob build only) | Your Google AdMob Rewarded Ad Unit ID used when players tap **SECRET** on the Partner Result screen. Leave unset in browser/dev preview. |

---

## 3. Free-Tier Deployment Guide (Render / Koyeb / Railway)

Because Node's built-in SQLite (`node:sqlite`) and Express run in one lightweight process, you can deploy for free:

### Option A: Render.com (Free Web Service + Free Cloudinary Image Storage)
1. Push this repository to GitHub (`.gitignore` excludes `.env` and `data/`).
2. Create a free account at **Cloudinary** and copy `Cloud Name`, `API Key`, and `API Secret` (free tier gives 25 credits/month and persists uploaded images across Render restarts).
3. On **Render**, create a **New Web Service** connected to your repo:
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `NODE_ENV=production node --experimental-strip-types server.ts` *(or install `tsx` as runtime and use `NODE_ENV=production npx tsx server.ts`; since `tsx` is in `package.json`, `NODE_ENV=production ./node_modules/.bin/tsx server.ts` works out of the box!)*
   - **Node Version**: `22`
4. Add Environment Variables in Render's dashboard:
   - `NODE_ENV=production`
   - `GEMINI_API_KEY=...`
   - `ADMIN_USERNAME=...`
   - `ADMIN_PASSWORD=...` (strong password)
   - `ADMIN_SESSION_SECRET=...` (long random string)
   - `CLOUDINARY_CLOUD_NAME=...`
   - `CLOUDINARY_API_KEY=...`
   - `CLOUDINARY_API_SECRET=...`
   - `CORS_ALLOWED_ORIGIN=*` (or your Android app WebView origin, e.g. `https://localhost,capacitor://localhost`)
   *(Note: If using Render's persistent disk or a VPS with persistent `./data`, SQLite `photos.db` and local uploads both persist on disk; otherwise pair with Turso/mounted volume for `DATA_DIR`.)*
5. Visit `https://your-service.onrender.com/admin` and sign in to upload Male & Female portraits.

---

## 4. Reusable Photo Service API Summary

### Public Game Endpoints (Used by Life Partner Choose & Future Games)
- `GET /api/photos/random/male?countryCode=BD&excludeIds=...` — Returns **1** random `ACTIVE` Male photo
- `GET /api/photos/random/female?countryCode=BD&excludeIds=...` — Returns **1** random `ACTIVE` Female photo
- `GET /api/photos/random?gender=MALE|FEMALE` — Generic pool endpoint
- `GET /api/photos/file/:id` — Serves an `ACTIVE` local image file (`404` if disabled/deleted)
- `POST /api/photos/player-submit` — Saves a player photo **only** when `consentAccepted: true`; returns `{ photoId, deleteToken }`
- `DELETE /api/photos/player-submit/:id` — Allows submitting player to delete their own photo with `X-Photo-Delete-Token`

- `POST /api/partner/generate` — Requires only `playerGender` (`MALE` or `FEMALE`); returns 1 random opposite-gender active real photo paired with an active admin partner profile (or unique generated fictional text) and an opaque signed `secretToken` (**never** leaks `secretInfo` before unlock)
- `POST /api/partner/reveal-secret` — Accepts `{ secretToken, rewardConfirmed: true }` and returns `{ secretInfo }` only after the rewarded ad flow finishes (`403` otherwise)

### Admin-Only Endpoints (Require `Authorization: Bearer <token>`)
- `GET /api/admin/dashboard` — Male, Female, Total, Disabled, Recent Upload, and Partner Profile counts
- `GET /api/admin/photos` — Filterable photo library
- `POST /api/admin/photos/upload` — Upload to `MALE` or `FEMALE` pool
- `PATCH /api/admin/photos/:id/enable` — Set photo `active`
- `PATCH /api/admin/photos/:id/disable` — Set photo `disabled`
- `DELETE /api/admin/photos/:id` — Permanently delete photo
- `GET /api/admin/profiles` — List fictional partner profiles (filterable by `gender` and `status`)
- `POST /api/admin/profiles` — Create fictional partner profile + locked `secretInfo` (linked to a specific active photo or random pool)
- `PATCH /api/admin/profiles/:id` — Edit partner profile fields or linked photo
- `PATCH /api/admin/profiles/:id/enable` — Set partner profile `active`
- `PATCH /api/admin/profiles/:id/disable` — Set partner profile `disabled`
- `DELETE /api/admin/profiles/:id` — Permanently delete partner profile

---

## 5. Connecting the Android APK / PWA to Your Deployed Backend

1. Before building the client bundle for Android (Capacitor / Cordova / Android WebView / TWA):
   Set `VITE_API_BASE_URL=https://your-deployed-backend-url` in `.env` (or pass it during `npm run build`).
2. Run `npm run build` and package `dist/` into your Android wrapper (for TWA hosting the same deployed URL, `VITE_API_BASE_URL` can stay empty because it uses same-origin).
3. Ensure `CORS_ALLOWED_ORIGIN` on the backend includes your Android WebView origin (`http://localhost`, `https://localhost`, `capacitor://localhost`, or `*` for public game routes).
4. **Google AdMob Rewarded Ads (Android APK)**:
   - Install `@capacitor-community/admob` (exposing `window.Capacitor.Plugins.AdMob`) or expose `window.AndroidAdMobBridge.showRewardedAd(adUnitId): Promise<boolean>` in your Android WebView shell.
   - Add your real AdMob App ID to Android `AndroidManifest.xml` and pass `VITE_ADMOB_ANDROID_APP_ID` and `VITE_ADMOB_REWARDED_AD_UNIT_ID` when running `npm run build` for the APK (do **not** hard-code fake IDs in source code).
   - In local development and AI Studio preview (where the native AdMob SDK is not present), tapping **SECRET** displays an explicit **Development Test Ad Preview** countdown modal so the lock/unlock flow can be tested honestly without simulating real ad revenue.
5. Never copy `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET`, `GEMINI_API_KEY`, or `CLOUDINARY_*` into the Android APK build.

---

## 6. Manual Setup Still Required After Deployment

1. Configure `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET`, and `GEMINI_API_KEY` in your hosting provider's Secrets/Environment panel.
2. (Recommended on free hosts without persistent disks) Attach a persistent disk volume at `DATA_DIR` for `photos.db` and configure `CLOUDINARY_*` keys for uploaded image storage.
3. Open `https://<your-deployed-domain>/admin`, sign in, upload initial `ACTIVE` Male and Female photos, and optionally add custom **Fictional Partner Profiles** with unique locked **Secret Information**.
4. Set `VITE_API_BASE_URL`, `VITE_ADMOB_ANDROID_APP_ID`, and `VITE_ADMOB_REWARDED_AD_UNIT_ID` when compiling a standalone Android APK pointing to your hosted backend.
