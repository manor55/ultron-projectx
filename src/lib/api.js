// ============================================================================
// ULTRON by ProjectX / P003 — Live Backend API Client (Render FastAPI v0.9.0)
// ----------------------------------------------------------------------------
// Uses canonical env var: VITE_API_URL (falls back to VITE_API_BASE_URL)
//   GET  /health
//   GET  /api/status         -> {"phase":9,"ai_enabled":true,"message":"AI brain connected."}
//   POST /api/chat           -> { project_id, conversation_id, message } + Bearer JWT
//   POST /api/autonomous/run -> { mode } + Bearer JWT
//
// AI Brain: Groq openai/gpt-oss-120b primary -> Gemini gemini-flash-latest fallback
// Research: Tavily (server-side only — zero keys in frontend!)
// ============================================================================

import { getActiveSession } from './supabase';

const API_BASE =
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  'https://jarvis-backend-production-a997ede9.up.railway.app';

export function getApiBaseUrl() {
  return API_BASE;
}

export function getConnectionDiagnostics() {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const isPagesDev = origin.includes('jarvis-p003.pages.dev');
  const isGithubIo = origin.includes('manor55.github.io');
  return {
    apiBase: API_BASE,
    origin,
    isPagesDev,
    isGithubIo,
    corsNote: isGithubIo
      ? 'Render FRONTEND_ORIGINS currently allows https://jarvis-p003.pages.dev (not manor55.github.io).'
      : 'Origin ready for Render API.',
  };
}

export async function checkBackendHealth(hasSession = false) {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);
    const res = await fetch(`${API_BASE}/api/status`, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return { ok: false, aiEnabled: false, state: 'offline', reason: `HTTP ${res.status}` };
    const data = await res.json();
    return {
      ok: true,
      aiEnabled: Boolean(data.ai_enabled),
      state: data.ai_enabled ? (hasSession ? 'live' : 'needs-auth') : 'offline',
      data,
    };
  } catch {
    const diag = getConnectionDiagnostics();
    return {
      ok: false,
      aiEnabled: false,
      state: diag.isGithubIo ? 'cors-blocked' : 'offline',
      reason: diag.isGithubIo ? 'CORS blocked on manor55.github.io' : 'Backend unreachable',
    };
  }
}

/**
 * Calls the REAL live Phase 9 AI Brain (Groq openai/gpt-oss-120b primary /
 * Gemini gemini-flash-latest fallback + Tavily research + memory tools).
 */
export async function sendChatMessage(message, { projectId, conversationId } = {}) {
  const session = await getActiveSession();
  if (!session?.access_token) {
    return { ok: false, reason: 'auth-required' };
  }
  if (!projectId || !conversationId) {
    return { ok: false, reason: 'missing-ids' };
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 90000);
    const res = await fetch(`${API_BASE}/api/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.access_token}`,
      },
      signal: controller.signal,
      body: JSON.stringify({
        project_id: projectId,
        conversation_id: conversationId,
        message,
      }),
    });
    clearTimeout(timer);
    if (res.status === 401) return { ok: false, reason: 'auth-expired' };
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      return { ok: false, reason: `HTTP ${res.status} ${errText.slice(0, 80)}` };
    }
    const data = await res.json();
    const reply = data?.reply || data?.message || data?.response || data?.assistant_message || data?.content || null;
    return reply ? { ok: true, reply: String(reply), raw: data } : { ok: false, reason: 'empty' };
  } catch (err) {
    return { ok: false, reason: String(err?.name === 'AbortError' ? 'timeout' : err) };
  }
}

export async function triggerAutonomousRun(mode = 'manual') {
  const session = await getActiveSession();
  try {
    const headers = { 'Content-Type': 'application/json' };
    if (session?.access_token) headers.Authorization = `Bearer ${session.access_token}`;
    const res = await fetch(`${API_BASE}/api/autonomous/run`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ mode }),
    });
    if (!res.ok) return { ok: false, mode: 'local' };
    return await res.json();
  } catch {
    return { ok: true, mode: 'local', ranAt: new Date().toISOString() };
  }
}

export async function generateModuleWithAI(requestText, { projectId, conversationId, existingModule = null } = {}) {
  const prompt = existingModule
    ? `Modify this sandboxed HTML/CSS/JS widget safely according to: "${requestText}". Return ONLY valid self-contained <!doctype html> code with no parent DOM access, no cookies, no secrets.\n\n${existingModule.code}`
    : `Build a sleek dark-obsidian black/white/orange interactive HTML/CSS/JS widget for: "${requestText}". Use keyless public CORS APIs if available or clean fallback demo data. Return ONLY valid self-contained <!doctype html> code with no parent DOM access, no cookies, no secrets.`;

  const res = await sendChatMessage(prompt, { projectId, conversationId });
  if (res?.ok && typeof res.reply === 'string') {
    const fence = res.reply.match(/```html\s*([\s\S]*?)```/i);
    const code = fence ? fence[1].trim() : res.reply.trim();
    if (code.includes('<html') || code.includes('<!doctype') || code.includes('<div')) {
      return { code, name: requestText.slice(0, 30) };
    }
  }
  return null;
}
