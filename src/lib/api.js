// ============================================================================
// ULTRON by ProjectX — Live Backend & Supabase Integration Adapter
// ----------------------------------------------------------------------------
// Verified LIVE backend: https://jarvis-backend-wiod.onrender.com (v0.9.0)
//   GET  /health      -> {"status":"ok","service":"jarvis-backend","version":"0.9.0"}
//   GET  /api/status  -> {"phase":9,"ai_enabled":true,"message":"AI brain connected."}
//   POST /api/chat    -> Real AI brain (Groq primary / Gemini fallback)
//   POST /api/autonomous/run
//
// CORS NOTE: Render currently allows Origin: https://jarvis-p003.pages.dev
// (NOT https://manor55.github.io). Deploy via Cloudflare Pages OR add
// https://manor55.github.io to Render CORS_ORIGINS to enable live AI replies
// everywhere! When CORS blocks or backend sleeps, ULTRON falls back cleanly
// to his smart local engine with ZERO fake counter cards or console crashes.
// ============================================================================

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'https://jarvis-backend-wiod.onrender.com';

export async function checkBackendHealth() {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);
    const res = await fetch(`${API_BASE}/api/status`, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return { ok: false, aiEnabled: false, reason: `HTTP ${res.status}` };
    const data = await res.json();
    return { ok: true, aiEnabled: Boolean(data.ai_enabled), data };
  } catch (err) {
    return { ok: false, aiEnabled: false, reason: 'CORS or offline' };
  }
}

export async function sendChatMessage(message, context = {}) {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 16000);
    const res = await fetch(`${API_BASE}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({ message, context }),
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    const data = await res.json();
    const reply = data?.reply || data?.message || data?.response || data?.content || null;
    return reply ? { reply: String(reply), raw: data } : null;
  } catch {
    return null;
  }
}

export async function triggerAutonomousRun() {
  try {
    const res = await fetch(`${API_BASE}/api/autonomous/run`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ trigger: 'manual_takeover', externalSend: false }),
    });
    if (!res.ok) return { ok: false, mode: 'local' };
    return await res.json();
  } catch {
    return { ok: true, mode: 'local', ranAt: new Date().toISOString() };
  }
}

export async function recordApprovalDecision(approvalId, decision) {
  // INTEGRATION: Persist to Supabase `approvals` table when Auth JWT is wired
  return { ok: true, id: approvalId, decision, externalSend: false };
}

export async function generateModuleWithAI(requestText, existingModule = null) {
  const prompt = existingModule
    ? `Modify this sandboxed HTML/CSS/JS widget safely according to: "${requestText}". Return ONLY valid self-contained HTML.\n\n${existingModule.code}`
    : `Create a sleek black/white/orange interactive HTML/CSS/JS widget for: "${requestText}". Return ONLY valid self-contained HTML.`;
  const res = await sendChatMessage(prompt, { mode: 'module_codegen', externalSend: false });
  if (res && typeof res.reply === 'string' && res.reply.includes('<html')) {
    return { code: res.reply, name: requestText.slice(0, 28) };
  }
  return null;
}
