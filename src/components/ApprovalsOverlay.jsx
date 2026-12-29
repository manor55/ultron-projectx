import React from 'react';
import { ArrowLeft, Check, ChevronRight, Code2, Copy, ShieldAlert, X } from 'lucide-react';

/**
 * Transparent Pending Approvals Overlay
 * Handles both standard external-action approvals AND ULTRON self-coded
 * module install/edit approvals (showing exact external API hosts, sandbox
 * status, and full inspectable code preview before Approve & Install!).
 */
export default function ApprovalsOverlay({
  approvals,
  selectedId,
  onSelect,
  onBack,
  onClose,
  onApprove,
  onReject,
  onCopy,
}) {
  const pending = approvals.filter((a) => a.status === 'pending');
  const selected = approvals.find((a) => a.id === selectedId) || null;
  const isModule = selected?.type === 'module' || selected?.type === 'module-edit';

  return (
    <div
      className="approvals-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Pending Approvals"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="overlay-inner">
        <div className="overlay-top">
          <div>
            <div className="overlay-eyebrow">
              {selected
                ? isModule
                  ? 'Self-Coded Module • Approve Before Install'
                  : 'Approval Detail • External Lock'
                : 'Transparent Overlay • Voice Ready'}
            </div>
            <h2 className="overlay-heading">
              {selected ? selected.shortHeading : `Pending Approvals (${pending.length})`}
            </h2>
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            {selected && (
              <button type="button" className="overlay-close-btn" onClick={onBack}>
                <ArrowLeft size={14} />
                <span>Back</span>
              </button>
            )}
            <button type="button" id="overlay-close-btn" className="overlay-close-btn" onClick={onClose}>
              <X size={14} />
              <span>Close</span>
            </button>
          </div>
        </div>

        {/* LIST VIEW — Clean Transparent HEADINGS ONLY */}
        {!selected ? (
          <>
            {pending.length === 0 ? (
              <div className="approval-detail-card" style={{ textAlign: 'center', padding: 36 }}>
                <div style={{ fontSize: 18, fontWeight: 500 }}>All caught up Manova.</div>
                <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                  No pending approvals waiting. Nothing was sent or installed externally.
                </div>
              </div>
            ) : (
              <div className="overlay-heading-list">
                {pending.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    id={`overlay-approval-${idx + 1}`}
                    className="overlay-heading-item"
                    onClick={() => onSelect(item.id)}
                  >
                    <span className="overlay-heading-num">0{idx + 1}</span>
                    <span className="overlay-heading-text">{item.title}</span>
                    <ChevronRight size={18} color="#ff8c42" />
                  </button>
                ))}
              </div>
            )}

            <div className="overlay-hint">
              Tap or say <strong>"first approval"</strong> for full detail · Press or say <strong>"close"</strong> to dismiss
            </div>
          </>
        ) : (
          /* FULL DETAIL VIEW — Approve / Reject / Copy + Safety Guard */
          <div className="approval-detail-card">
            <div className="safety-banner">
              {isModule ? <Code2 size={16} style={{ flexShrink: 0 }} /> : <ShieldAlert size={16} style={{ flexShrink: 0 }} />}
              <span>
                {isModule ? (
                  <>
                    <strong>SANDBOXED CODE REVIEW:</strong> This module runs inside an isolated{' '}
                    <code>iframe allow-scripts</code> sandbox (cannot read parent DOM, cookies, or <code>.env</code>).
                    Approve only if you trust it.
                  </>
                ) : (
                  <>
                    <strong>EXTERNAL ACTION LOCKED:</strong> Approving queues this item only. Nothing is sent,
                    posted, deployed, or spent automatically without Manova OK.
                  </>
                )}
              </span>
            </div>

            <div className="detail-meta-grid">
              <div className="detail-meta-cell">
                <div className="detail-meta-label">{isModule ? 'External Hosts' : 'Channel'}</div>
                <div className="detail-meta-val">
                  {isModule
                    ? selected.modulePayload?.externalHosts?.length
                      ? selected.modulePayload.externalHosts.join(', ')
                      : 'None • Offline Safe'
                    : selected.channel}
                </div>
              </div>
              <div className="detail-meta-cell">
                <div className="detail-meta-label">{isModule ? 'Version' : 'Project'}</div>
                <div className="detail-meta-val">
                  {isModule ? `v${selected.modulePayload?.version || 1} (${selected.modulePayload?.source || 'self-coded'})` : selected.project}
                </div>
              </div>
              <div className="detail-meta-cell">
                <div className="detail-meta-label">Risk Gate</div>
                <div className="detail-meta-val" style={{ color: 'var(--accent-orange-bright)' }}>
                  {selected.risk}
                </div>
              </div>
            </div>

            <div>
              <div className="detail-meta-label" style={{ marginBottom: 6 }}>
                {isModule ? 'Generated Sandboxed Code Preview' : 'Draft Preview (Read-Only Safe Lock)'}
              </div>
              <div className="draft-box" style={isModule ? { fontFamily: 'var(--font-mono)', fontSize: 11, maxHeight: 220, overflowY: 'auto' } : undefined}>
                {selected.draft}
              </div>
            </div>

            <div className="approval-action-bar">
              <button
                type="button"
                id="btn-approve-item"
                className="btn-primary-orange"
                onClick={() => onApprove(selected.id)}
              >
                <Check size={16} />
                <span>{isModule ? 'Approve & Install' : 'Approve'}</span>
              </button>
              <button
                type="button"
                id="btn-reject-item"
                className="btn-danger-ghost"
                onClick={() => onReject(selected.id)}
              >
                <X size={16} />
                <span>Reject</span>
              </button>
              <button
                type="button"
                id="btn-copy-item"
                className="btn-neutral-ghost"
                onClick={() => onCopy(selected)}
              >
                <Copy size={15} />
                <span>{isModule ? 'Copy Code' : 'Copy Draft'}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
