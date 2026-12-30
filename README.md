# ULTRON by ProjectX — Self-Extending 3D JARVIS OS

A living, **self-coding & self-learning** AI partner interface built with **React + Vite + Vanilla CSS** (zero paid libraries, zero hardcoded secrets).

## What Makes ULTRON Real

- **Zero Default Cards / 24/7 Living Core**: Opens straight onto the pure **3D interactive engine anatomy** — no office 9–6 filler, no hardcoded example cards.
- **Interactive 3D Touchable Engine Anatomy**: Drag anywhere to orbit/tilt in 3D, scroll to zoom, and tap any of the 8 glowing subsystems (`ULTRON Brain`, `Memory Core`, `Autonomous Workers`, `Voice & Context Intake`, `Safety Lock Gate`, `Soul & Power Core`, `Action Output Shaft`, `Health & Shield`) to draw an animated SVG leader line explaining what that part does.
- **Universal Self-Coding & Self-Learning Module Engine (`src/lib/moduleEngine.js`)**:
  - Ask for **anything** — *cricket score*, *F1 live standings*, *live trading chart*, *weather*, *currency converter*, *focus timer*, *calculator*, *world clock*, or any custom tracker/widget.
  - If already learned, ULTRON opens it immediately where you asked (`"left top"`, `"down under tasks"`, `"right of X"`, `"above X"`).
  - If **not** yet learned, ULTRON writes a brand-new interactive HTML/CSS/JS module himself, runs a static safety scan, and queues it into **Pending Approvals** showing exact external API hosts (e.g. `api.openf1.org`, `api.open-meteo.com`, `api.binance.com`, `api.frankfurter.app`) and full inspectable code.
  - Runs strictly inside `<iframe sandbox="allow-scripts">` — zero access to parent DOM, cookies, `.env`, or `localStorage`.
  - **Self-Edit & 1-Click Rollback**: Inspect/edit live code or say `"edit cricket card make green"` → queues a versioned edit approval with instant `Undo` rollback.
- **Hard Human-in-the-Loop Safety**: Transparent Pending Approvals overlay (`"show pending approvals"` → `"first approval"` → **Approve / Reject / Copy** → `"close"`). Nothing is ever sent, posted, deployed, spent, or installed without Manova's OK.
- **Short Tanglish Voice + Text Control**: Browser `SpeechRecognition` (`en-IN`) + optional `speechSynthesis` voice replies.

## Production Wiring (ULTRON by ProjectX / P003)

- **Frontend**: Cloudflare Pages `jarvis-p003` (`https://jarvis-p003.pages.dev`)
- **Backend**: Render `jarvis-backend` (`https://jarvis-backend-wiod.onrender.com`, FastAPI v0.9.0)
- **Supabase (Mumbai)**: Project `P003` (`https://qigkmvwehyvwzkqvwyyt.supabase.co`)
- **AI Brain**: Groq `openai/gpt-oss-120b` primary → Gemini `gemini-flash-latest` fallback
- **Research**: Tavily (server-side only)
- **Autonomous Schedule**: GitHub Actions Mon–Fri `09:30 / 13:00 / 17:30 IST`
- **Invite-Only Users**: Owner (`manovamano444@gmail.com`) & Partner (`santhiyaroser@gmail.com`)
- **3D Engine**: Procedural `public/engine.glb` loaded via Three.js `GLTFLoader` + 360° `OrbitControls` + 8 projected anatomy pins

### Frontend Environment Variables (Public Only — Never Commit Secrets)

Copy `.env.example` to `.env.local` for local dev, or set in Cloudflare Pages (`jarvis-p003` → Settings → Environment Variables):

- `VITE_API_URL=https://jarvis-backend-wiod.onrender.com`
- `VITE_SUPABASE_URL=https://qigkmvwehyvwzkqvwyyt.supabase.co`
- `VITE_SUPABASE_ANON_KEY=<public anon key ONLY — RLS protects all tables>`

Backend secrets (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `GROQ_API_KEY`, `GEMINI_API_KEY`, `TAVILY_API_KEY`, `FRONTEND_ORIGINS`) live strictly on Render / GitHub Actions. If serving from `https://manor55.github.io`, add it to Render `FRONTEND_ORIGINS`.

> P003 synced tables: `profiles`, `projects`, `project_members`, `tasks`, `conversations`, `messages`, `memories`, `ai_usage`, `approvals`, `activity_log`, `comments` (briefing), `leads`.
>
> Note: PDF lists `https://workflowpr.online` (double-check DNS vs `workflowpro.online`).

## Run Locally

```bash
npm install
npm run dev
npm run build
```

<!-- workspace2 deploy 8237ada -->
<!-- deploy trigger workspace6 0c88cb0 -->

<!-- deploy trigger workspace8 4b068d4 -->
