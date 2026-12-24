// ============================================================================
// ULTRON by ProjectX — Live Backend & Supabase Integration Adapter
// ----------------------------------------------------------------------------
// Verified LIVE FastAPI OpenAPI schema (https://jarvis-backend-wiod.onrender.com):
//   GET  /health
//   GET  /api/status            -> {"phase":9,"ai_enabled":true,"message":"AI brain connected."}
//   POST /api/chat              -> REQUIRED: { project_id, conversation_id, message }
//                                  AUTH:     Authorization: Bearer <supabase_jwt> (401 "Sign in first.")
//   POST /api/autonomous/run    -> { mode }
//
// CORS verified:
//   - https://jarvis-p003.pages.dev -> ALLOWED (200)
//   - https://manor55.github.io     -> Disallowed CORS origin (400)
// ============================================================================

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'https://jarvis-backend-wiod.onrender.com';
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || 'https://qigkmvwehyvwzkqvwyyt.supabase.co';
const SESSION_KEY = 'ultron_supabase_session_v1';

export function getSavedSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveSession(session) {
  try {
    if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    else localStorage.removeItem(SESSION_KEY);
  } catch {
    // ignore
  }
}

export function getConnectionDiagnostics() {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const isPagesDev = origin.includes('jarvis-p003.pages.dev');
  const isGithubIo = origin.includes('manor55.github.io');
  return {
    apiBase: API_BASE,
    supabaseUrl: SUPABASE_URL,
    origin,
    isPagesDev,
    isGithubIo,
    corsNote: isGithubIo
      ? 'Render CORS blocks manor55.github.io (allows jarvis-p003.pages.dev).'
      : 'Origin ready for Render API.',
  };
}

export async function checkBackendHealth() {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);
    const res = await fetch(`${API_BASE}/api/status`, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return { ok: false, aiEnabled: false, state: 'offline', reason: `HTTP ${res.status}` };
    const data = await res.json();
    const session = getSavedSession();
    const hasAuth = Boolean(session?.accessToken && session?.projectId && session?.conversationId);
    return {
      ok: true,
      aiEnabled: Boolean(data.ai_enabled),
      hasAuth,
      state: data.ai_enabled ? (hasAuth ? 'live' : 'needs-auth') : 'offline',
      data,
    };
  } catch {
    const diag = getConnectionDiagnostics();
    return {
      ok: false,
      aiEnabled: false,
      state: diag.isGithubIo ? 'cors-blocked' : 'offline',
      reason: diag.isGithubIo ? 'CORS blocked on github.io' : 'Backend unreachable',
    };
  }
}

export async function sendChatMessage(message) {
  const session = getSavedSession();
  if (!session?.accessToken || !session?.projectId || !session?.conversationId) {
    return { ok: false, reason: 'auth-required' };
  }
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);
    const res = await fetch(`${API_BASE}/api/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.accessToken}`,
      },
      signal: controller.signal,
      body: JSON.stringify({
        project_id: session.projectId,
        conversation_id: session.conversationId,
        message,
      }),
    });
    clearTimeout(timer);
    if (res.status === 401) return { ok: false, reason: 'auth-expired' };
    if (!res.ok) return { ok: false, reason: `HTTP ${res.status}` };
    const data = await res.json();
    const reply = data?.reply || data?.message || data?.response || data?.content || null;
    return reply ? { ok: true, reply: String(reply), raw: data } : { ok: false, reason: 'empty' };
  } catch {
    return { ok: false, reason: 'network' };
  }
}

export async function triggerAutonomousRun() {
  const session = getSavedSession();
  try {
    const headers = { 'Content-Type': 'application/json' };
    if (session?.accessToken) headers.Authorization = `Bearer ${session.accessToken}`;
    const res = await fetch(`${API_BASE}/api/autonomous/run`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ mode: 'manual' }),
    });
    if (!res.ok) return { ok: false, mode: 'local' };
    return await res.json();
  } catch {
    return { ok: true, mode: 'local', ranAt: new Date().toISOString() };
  }
}

export async function recordApprovalDecision(approvalId, decision) {
  // INTEGRATION: Persist to Supabase `approvals` table once signed in
  return { ok: true, id: approvalId, decision, externalSend: false };
}

export async function generateModuleWithAI(requestText, existingModule = null) {
  const prompt = existingModule
    ? `Modify this sandboxed HTML/CSS/JS widget safely according to: "${requestText}". Return ONLY valid self-contained HTML.\n\n${existingModule.code}`
    : `Create a sleek black/white/orange interactive HTML/CSS/JS widget for: "${requestText}". Return ONLY valid self-contained HTML.`;
  const res = await sendChatMessage(prompt);
  if (res?.ok && typeof res.reply === 'string' && res.reply.includes('<html')) {
    return { code: res.reply, name: requestText.slice(0, 28) };
  }
  return null;
}
