import React, { useState } from 'react';
import { CheckCircle2, KeyRound, Lock, LogOut, ShieldCheck, X } from 'lucide-react';
import {
  DEFAULT_SUPABASE_URL,
  getSupabaseConfig,
  INVITE_ONLY_USERS,
  saveRuntimeAnonKey,
  signInInviteOnly,
  signOutUser,
} from '../lib/supabase';

/**
 * Invite-Only Supabase P003 Auth Modal
 * - Once signed in, Supabase persists & auto-refreshes the session forever
 *   so the live Phase 9 AI Brain stays ALWAYS connected across reloads!
 * - Zero secrets hardcoded. Uses VITE_SUPABASE_ANON_KEY from env, or allows
 *   entering the PUBLIC anon key once in-browser on static preview builds.
 */
export default function AuthGate({
  session,
  aiState,
  onSignedIn,
  onSignedOut,
  onClose,
}) {
  const cfg = getSupabaseConfig();
  const [email, setEmail] = useState(INVITE_ONLY_USERS[0]);
  const [password, setPassword] = useState('');
  const [anonKeyInput, setAnonKeyInput] = useState(cfg.anonKey);
  const [showKeyField, setShowKeyField] = useState(!cfg.configured);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSignIn = async (e) => {
    e.preventDefault();
    setError('');
    if (!cfg.configured && !anonKeyInput.trim()) {
      setShowKeyField(true);
      setError('Enter your public Supabase anon key first (from Supabase → Settings → API).');
      return;
    }
    if (!email.trim() || !password) {
      setError('Enter email and password.');
      return;
    }
    try {
      setLoading(true);
      if (anonKeyInput.trim() && anonKeyInput.trim() !== cfg.anonKey) {
        saveRuntimeAnonKey(anonKeyInput.trim());
      }
      const data = await signInInviteOnly(email, password);
      setPassword('');
      onSignedIn(data.session);
    } catch (err) {
      setError(err?.message || 'Sign in failed. Check credentials & invite-only access.');
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    setLoading(true);
    try {
      await signOutUser();
      onSignedOut();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="approvals-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="ULTRON P003 Sign In"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="approval-detail-card" style={{ maxWidth: 440, gap: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
          <div>
            <div className="overlay-eyebrow">Supabase P003 • Invite-Only</div>
            <h2 className="overlay-heading" style={{ fontSize: 22 }}>
              {session ? 'ULTRON Connected' : 'Sign In to Live AI'}
            </h2>
          </div>
          <button type="button" className="overlay-close-btn" onClick={onClose} aria-label="Close">
            <X size={14} />
            <span>Close</span>
          </button>
        </div>

        {session ? (
          <>
            <div
              className="safety-banner"
              style={{ color: '#4ade80', borderColor: 'rgba(34,197,94,0.35)', background: 'rgba(34,197,94,0.1)' }}
            >
              <CheckCircle2 size={16} style={{ flexShrink: 0 }} />
              <span>
                Signed in as <strong>{session.user?.email}</strong>. Session persists automatically across reloads.
              </span>
            </div>

            <div className="detail-meta-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
              <div className="detail-meta-cell">
                <div className="detail-meta-label">AI Brain</div>
                <div className="detail-meta-val" style={{ fontSize: 12 }}>
                  {aiState === 'live' ? 'Groq / Gemini Live' : 'CORS Pending'}
                </div>
              </div>
              <div className="detail-meta-cell">
                <div className="detail-meta-label">Database</div>
                <div className="detail-meta-val" style={{ fontSize: 12 }}>P003 Mumbai</div>
              </div>
            </div>

            {aiState === 'cors-blocked' && (
              <div className="safety-banner">
                <ShieldCheck size={15} style={{ flexShrink: 0 }} />
                <span>
                  On <code>manor55.github.io</code>, add it to Render <code>FRONTEND_ORIGINS</code> or open{' '}
                  <strong>jarvis-p003.pages.dev</strong> for live replies.
                </span>
              </div>
            )}

            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" className="btn-danger-ghost" style={{ height: 38, fontSize: 12.5 }} onClick={handleSignOut} disabled={loading}>
                <LogOut size={14} />
                <span>Sign Out</span>
              </button>
              <button type="button" className="btn-neutral-ghost" style={{ height: 38, fontSize: 12.5, flex: 1, justifyContent: 'center' }} onClick={onClose}>
                Done
              </button>
            </div>
          </>
        ) : (
          <form onSubmit={handleSignIn} style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
            <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
              Sign in once — ULTRON stays connected to your live Phase 9 AI Brain (<strong>Groq gpt-oss-120b</strong> → Gemini fallback) and Supabase memory.
            </div>

            <div className="auth-field">
              <label htmlFor="auth-email" className="detail-meta-label">Email (Owner / Partner)</label>
              <input
                id="auth-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="manovamano444@gmail.com"
                autoComplete="email"
                required
              />
            </div>

            <div className="auth-field">
              <label htmlFor="auth-password" className="detail-meta-label">Password</label>
              <input
                id="auth-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Your P003 password"
                autoComplete="current-password"
                required
              />
            </div>

            {showKeyField && (
              <div className="auth-field">
                <label htmlFor="auth-anon" className="detail-meta-label">
                  Public Supabase Anon Key (P003)
                </label>
                <input
                  id="auth-anon"
                  type="text"
                  value={anonKeyInput}
                  onChange={(e) => setAnonKeyInput(e.target.value)}
                  placeholder="eyJ... (public anon key ONLY)"
                  style={{ fontFamily: 'var(--font-mono)', fontSize: 11 }}
                />
                <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
                  URL: <code>{DEFAULT_SUPABASE_URL}</code> · Never paste <code>service_role</code> key!
                </div>
              </div>
            )}

            {!showKeyField && (
              <button
                type="button"
                className="card-link-btn"
                style={{ alignSelf: 'flex-start', padding: 0 }}
                onClick={() => setShowKeyField(true)}
              >
                <KeyRound size={11} />
                <span>Public anon key settings</span>
              </button>
            )}

            {error && <div className="sandbox-error" style={{ fontSize: 12 }}>{error}</div>}

            <button type="submit" id="auth-submit-btn" className="btn-primary-orange" style={{ justifyContent: 'center' }} disabled={loading}>
              <Lock size={14} />
              <span>{loading ? 'Signing in…' : 'Sign In & Stay Connected'}</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
