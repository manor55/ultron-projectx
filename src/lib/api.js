// ============================================================================
// ULTRON by ProjectX — Backend & Supabase Integration Adapter
// ----------------------------------------------------------------------------
// Runs seamlessly in zero-config DEMO mode out of the box (no secrets needed).
// To wire live backend on Cloudflare Pages, set env vars from .env.example:
//   VITE_MODE=live
//   VITE_API_BASE_URL=https://jarvis-backend-wiod.onrender.com
//   VITE_SUPABASE_URL=https://qigkmvwehyvwzkqvwyyt.supabase.co
//   VITE_SUPABASE_ANON_KEY=<public-anon-key-only>
//
// EXACT BACKEND ENDPOINTS (from ProjectX Full Pack):
//   GET  /health
//   GET  /api/status
//   POST /api/chat
//   POST /api/autonomous/run
//
// EXACT BACKEND TOOLS (NO external-send tool exists!):
//   create_task, save_memory, draft_for_approval, update_task_status,
//   create_project, save_lead, web_research
// ============================================================================

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'https://jarvis-backend-wiod.onrender.com';
const MODE = import.meta.env.VITE_MODE || 'demo';

export function isLiveMode() {
  return MODE === 'live';
}

// INTEGRATION: Health check against FastAPI Render Free instance
export async function checkBackendHealth() {
  if (!isLiveMode()) {
    return { ok: true, mode: 'demo', engine: 'nominal' };
  }
  try {
    const res = await fetch(`${API_BASE}/health`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (err) {
    return { ok: false, mode: 'fallback-demo', error: String(err) };
  }
}

// INTEGRATION: Fetch live system status from GET /api/status
export async function fetchSystemStatus() {
  if (!isLiveMode()) {
    return {
      status: 'nominal',
      mode: 'demo',
      schedule: 'Mon–Fri 09:30 / 13:00 / 17:30 IST',
    };
  }
  const res = await fetch(`${API_BASE}/api/status`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

// INTEGRATION: Send message to POST /api/chat (Groq primary, Gemini fallback)
export async function sendChatMessage(message, context = {}) {
  if (!isLiveMode()) {
    return null; // Handled locally by commandEngine.js in demo mode
  }
  const res = await fetch(`${API_BASE}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    // Include Supabase Auth JWT bearer header when invite-only Auth session is wired
    body: JSON.stringify({ message, context }),
  });
  if (!res.ok) throw new Error(`Chat API error ${res.status}`);
  return res.json();
}

// INTEGRATION: Trigger manual Away autonomous run (POST /api/autonomous/run)
export async function triggerAutonomousRun() {
  if (!isLiveMode()) {
    return { ok: true, mode: 'demo', ranAt: new Date().toISOString() };
  }
  const res = await fetch(`${API_BASE}/api/autonomous/run`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ trigger: 'manual_takeover', externalSend: false }),
  });
  if (!res.ok) throw new Error(`Autonomous run error ${res.status}`);
  return res.json();
}

// INTEGRATION: Persist approval decision to Supabase `approvals` table (NEVER auto-send!)
export async function recordApprovalDecision(approvalId, decision) {
  // decision: 'approved' | 'rejected'
  if (!isLiveMode()) {
    return { ok: true, id: approvalId, decision, externalSend: false };
  }
  // Wire @supabase/supabase-js client here with RLS (owner + partner invite-only)
  return { ok: true, id: approvalId, decision, externalSend: false };
}

// INTEGRATION: Ask live FastAPI backend (Groq primary / Gemini fallback) to write
// or edit a sandboxed HTML/CSS/JS widget module from scratch for ANY request.
// Always scanned with scanModuleSafety() and queued into Pending Approvals
// before installation!
export async function generateModuleWithAI(requestText, existingModule = null) {
  if (!isLiveMode()) {
    return null; // Demo/offline uses local synthesizeModule() / applyNaturalEditToModule()
  }
  const prompt = existingModule
    ? `Modify this sandboxed HTML/CSS/JS widget safely according to: "${requestText}". Return ONLY valid self-contained HTML with no parent DOM access, no cookies, no secrets.\n\n${existingModule.code}`
    : `Create a sleek dark-obsidian black/white/orange interactive HTML/CSS/JS widget for: "${requestText}". Use keyless public CORS APIs if helpful (or graceful demo fallback). Return ONLY valid self-contained HTML with no parent DOM access, no cookies, no secrets.`;

  const res = await fetch(`${API_BASE}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message: prompt,
      context: { mode: 'module_codegen', externalSend: false },
    }),
  });
  if (!res.ok) throw new Error(`Module AI error ${res.status}`);
  return res.json();
}
