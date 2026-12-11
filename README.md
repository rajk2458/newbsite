# CodeVault: Personal Coding Knowledge Hub

Single-page app (plain HTML/CSS/JavaScript, no framework, no build tools) plus one Vercel serverless function for the AI Companion.

```
public/index.html   page shell + startup guard
public/app.js       the whole app (UI, code library, notes, screenshots, tasks, revision, projects, memory, AI companion)
api/chat.js         server-side AI proxy (holds ANTHROPIC_API_KEY, rate limit, input validation)
scripts/            build check + local dev server
vercel.json         Vercel settings (serves /public, runs /api)
.env.example        environment variable names (no secrets)
```

## Run locally
1. Install Node.js 18+.
2. `cp .env.example .env` and fill in `ANTHROPIC_API_KEY` (and a private `APP_ACCESS_KEY`).
3. `npm run build` (checks the code compiles) then `npm start`, and open http://localhost:3000.

No `npm install` is needed: there are no dependencies.

## Deploy on Vercel
**Option A: GitHub (recommended)**
1. Create a GitHub repo and upload the WHOLE unzipped folder (use drag-and-drop in "Add file > Upload files", do not paste file contents). `public/app.js` and `public/index.html` must both be present. `.env` is git-ignored, never upload it.
2. On vercel.com choose Add New > Project > import the repo. Framework Preset: **Other**. Leave build settings as they are (vercel.json sets them).
3. Before deploying, add Environment Variables: `ANTHROPIC_API_KEY`, `APP_ACCESS_KEY` (and optionally `ANTHROPIC_MODEL`, `RATE_LIMIT_PER_MIN`).
4. Deploy. Open the URL on any device.

**Option B: CLI**: `npm i -g vercel`, then `vercel`, add the env vars in the dashboard, then `vercel --prod`.

On first AI message the site asks for your `APP_ACCESS_KEY` once per device.

## Important: where your data lives
Notes, code, screenshots, tasks, memories and chats are stored in **the browser's IndexedDB on each device**. There is no database, so:
- Data does **not** sync between your phone and laptop.
- Your data in the Claude preview is separate from the Vercel site. To move text data: Settings > Copy export in the old app, then Settings > Import in the new one. Screenshots/images are not included in the export.
- Clearing browser site data erases the vault.

Cross-device sync needs a database (e.g. Supabase). A schema for that is provided separately (`codevault_supabase_schema.sql`) but the app is **not** connected to it yet.

## AI and voice
- AI: browser -> `/api/chat` -> Anthropic API. The key stays on the server.
- Voice input uses the browser's speech recognition (Chrome/Edge/Android Chrome); spoken replies use the browser's speech synthesis.
- Memory retrieval is keyword and recency based, running in the browser.
