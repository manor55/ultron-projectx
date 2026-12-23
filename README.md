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

## Integration Map (`VITE_MODE=live`)

Copy `.env.example` to `.env.local` (or set in Cloudflare Pages env settings — never commit real secrets):

- `VITE_API_BASE_URL=https://jarvis-backend-wiod.onrender.com` (`GET /health`, `GET /api/status`, `POST /api/chat`, `POST /api/autonomous/run`)
- `VITE_SUPABASE_URL=https://qigkmvwehyvwzkqvwyyt.supabase.co` (public `VITE_SUPABASE_ANON_KEY` only — RLS protects all tables)
- In live mode, `generateModuleWithAI()` in `src/lib/api.js` routes any arbitrary module/edit request through your FastAPI Groq/Gemini backend straight into the exact same Approval + Sandbox + Rollback pipeline.

> Note: PDF lists `https://workflowpr.online` (double-check DNS vs `workflowpro.online`).

## Run Locally

```bash
npm install
npm run dev
npm run build
```
