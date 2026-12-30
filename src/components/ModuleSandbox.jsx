import React, { useState } from 'react';
import { Code2, RotateCcw, ShieldCheck, Trash2, Check, X } from 'lucide-react';
import { scanModuleSafety } from '../lib/moduleEngine';

/**
 * Sandboxed Live Module Runner
 * ----------------------------------------------------------------------------
 * Runs ULTRON's self-coded & self-edited HTML/CSS/JS modules safely inside
 * `<iframe sandbox="allow-scripts">` — NO same-origin DOM access, NO cookies,
 * NO .env secrets, NO parent localStorage access, NO auto-navigation.
 *
 * Includes built-in Code Inspector, direct Edit → Approval submission,
 * 1-click Version Rollback, and Forget Module actions.
 */
export default function ModuleSandbox({
  mod,
  onProposeCodeEdit,
  onRollback,
  onForget,
}) {
  const [showCode, setShowCode] = useState(false);
  const [draftCode, setDraftCode] = useState(mod.code);
  const [safetyMsg, setSafetyMsg] = useState('');

  const handleOpenCode = () => {
    setDraftCode(mod.code);
    setSafetyMsg('');
    setShowCode((v) => !v);
  };

  const handleSaveEdit = () => {
    const check = scanModuleSafety(draftCode);
    if (!check.safe) {
      setSafetyMsg(`Blocked: ${check.issues.join(', ')}`);
      return;
    }
    setSafetyMsg('');
    onProposeCodeEdit(mod, draftCode, 'Manual code edit');
    setShowCode(false);
  };

  return (
    <div className="sandbox-card-wrap">
      {!showCode ? (
        <iframe
          className="sandbox-iframe"
          sandbox="allow-scripts"
          srcDoc={mod.code}
          title={mod.name}
          loading="lazy"
        />
      ) : (
        <div className="sandbox-editor-wrap">
          <div className="sandbox-editor-head">
            <span>Inspect / Edit Code (Sandbox Checked)</span>
            <button type="button" className="card-ctrl-btn" onClick={() => setShowCode(false)} aria-label="Close code editor">
              <X size={13} />
            </button>
          </div>
          <textarea
            className="sandbox-textarea"
            value={draftCode}
            onChange={(e) => setDraftCode(e.target.value)}
            spellCheck={false}
          />
          {safetyMsg && <div className="sandbox-error">{safetyMsg}</div>}
          <div className="sandbox-editor-actions">
            <button type="button" className="btn-primary-orange" style={{ height: 30, fontSize: 11.5, padding: '0 12px' }} onClick={handleSaveEdit}>
              <Check size={13} />
              <span>Send to Approval</span>
            </button>
          </div>
        </div>
      )}

      {/* Compact Meta & Control Bar */}
      <div className="sandbox-footer">
        <div className="sandbox-meta">
          <ShieldCheck size={11} color="#22c55e" />
          <span>v{mod.version || 1}</span>
          <span>•</span>
          <span>{mod.externalHosts?.length ? mod.externalHosts[0] : 'Sandbox Local'}</span>
        </div>
        <div className="sandbox-actions">
          <button
            type="button"
            className={`sandbox-mini-btn ${showCode ? 'active' : ''}`}
            onClick={handleOpenCode}
            title="Inspect or edit module code"
          >
            <Code2 size={11} />
            <span>Code</span>
          </button>
          {mod.history?.length > 0 && (
            <button
              type="button"
              className="sandbox-mini-btn"
              onClick={() => onRollback(mod.id)}
              title="Rollback to previous version"
            >
              <RotateCcw size={11} />
              <span>Undo</span>
            </button>
          )}
          <button
            type="button"
            className="sandbox-mini-btn danger"
            onClick={() => onForget(mod.id)}
            title="Forget & delete learned module"
          >
            <Trash2 size={11} />
          </button>
        </div>
      </div>
    </div>
  );
}
