import React, { useState } from 'react';
import {
  Check,
  ChevronRight,
  FileText,
  FolderKanban,
  Mail,
  ShieldAlert,
  Sparkles,
  UserPlus,
  Wallet,
} from 'lucide-react';

function ApprovalIcon({ type }) {
  if (type === 'spend') return <Wallet size={15} />;
  if (type === 'email') return <Mail size={15} />;
  if (type === 'worker') return <UserPlus size={15} />;
  return <FileText size={15} />;
}

export function ApprovalsCardBody({ approvals, onSelectApproval }) {
  const pending = approvals.filter((a) => a.status === 'pending');
  if (pending.length === 0) {
    return (
      <div style={{ padding: '18px 8px', textAlign: 'center', color: 'var(--text-muted)', fontSize: 12.5 }}>
        All clear Manova. Zero pending approvals.
      </div>
    );
  }
  return (
    <>
      {pending.map((item) => (
        <button
          key={item.id}
          type="button"
          className="item-row clickable"
          onClick={() => onSelectApproval(item.id)}
        >
          <div className="item-icon-box">
            <ApprovalIcon type={item.type} />
          </div>
          <div className="item-main">
            <div className="item-title">{item.shortHeading}</div>
            <div className="item-sub">{item.subtitle}</div>
          </div>
          <ChevronRight size={14} color="rgba(255,255,255,0.38)" />
        </button>
      ))}
    </>
  );
}

export function TasksCardBody({ tasks, onToggleTask, onAddTask }) {
  const [draft, setDraft] = useState('');
  const handleSubmit = (e) => {
    e.preventDefault();
    const val = draft.trim();
    if (!val) return;
    onAddTask(val);
    setDraft('');
  };

  return (
    <>
      {tasks.map((t) => (
        <button
          key={t.id}
          type="button"
          className="item-row clickable"
          onClick={() => onToggleTask(t.id)}
        >
          <span className={`task-check ${t.done ? 'done' : ''}`}>
            {t.done && <Check size={11} strokeWidth={3} />}
          </span>
          <div className="item-main">
            <div
              className="item-title"
              style={{
                textDecoration: t.done ? 'line-through' : 'none',
                opacity: t.done ? 0.55 : 1,
              }}
            >
              {t.title}
            </div>
          </div>
          <span className={`tag-pill ${t.tagType === 'orange' ? 'orange' : t.tagType === 'blue' ? 'blue' : ''}`}>
            {t.due}
          </span>
        </button>
      ))}

      <form className="inline-add" onSubmit={handleSubmit}>
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Add task..."
          aria-label="Add new task"
        />
        <button type="submit">Add</button>
      </form>
    </>
  );
}

export function LeadsCardBody({ leads, onAddLead }) {
  const [draft, setDraft] = useState('');
  const handleSubmit = (e) => {
    e.preventDefault();
    const val = draft.trim();
    if (!val) return;
    onAddLead(val);
    setDraft('');
  };

  return (
    <>
      {leads.map((lead) => (
        <div key={lead.id} className="item-row">
          <div className="lead-avatar">{lead.initials}</div>
          <div className="item-main">
            <div className="item-title">{lead.name}</div>
            <div className="item-sub">{lead.meta}</div>
          </div>
          <span className={`status-dot ${lead.status}`} title={`Score ${lead.score}`} />
        </div>
      ))}

      <form className="inline-add" onSubmit={handleSubmit}>
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Save lead..."
          aria-label="Save new lead"
        />
        <button type="submit">Save</button>
      </form>
    </>
  );
}

export function ProjectsCardBody({ projects }) {
  return (
    <>
      {projects.map((p) => (
        <div
          key={p.id}
          style={{
            padding: '9px 10px',
            borderRadius: 12,
            background: 'rgba(255,255,255,0.032)',
            border: '1px solid rgba(255,255,255,0.055)',
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
              <FolderKanban size={13} color="#ff8c42" />
              <span className="item-title">{p.name}</span>
            </div>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10.5, color: 'var(--text-secondary)' }}>
              {p.progress}%
            </span>
          </div>
          <div className="item-sub" style={{ marginTop: 0 }}>
            {p.meta}
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${p.progress}%` }} />
          </div>
          <div className="stage-flow">
            {p.stages.map((st, idx) => (
              <React.Fragment key={st.label}>
                <div className="stage-step">
                  <span className="stage-name">
                    <span className={`status-dot ${st.dot}`} style={{ width: 5, height: 5 }} />
                    {st.label}
                  </span>
                  <span className="stage-meta">{st.state}</span>
                </div>
                {idx < p.stages.length - 1 && (
                  <span style={{ color: 'rgba(255,255,255,0.22)', fontSize: 10 }}>→</span>
                )}
              </React.Fragment>
            ))}
          </div>
        </div>
      ))}
    </>
  );
}

export function WorkersCardBody({ workers, onToggleWorker }) {
  return (
    <>
      {workers.map((w) => (
        <button
          key={w.id}
          type="button"
          className="item-row clickable"
          onClick={() => onToggleWorker(w.id)}
          title="Tap to toggle worker state"
        >
          <div
            className="lead-avatar"
            style={{
              background:
                w.tone === 'orange'
                  ? 'rgba(255,107,26,0.16)'
                  : w.tone === 'green'
                    ? 'rgba(34,197,94,0.12)'
                    : 'rgba(255,255,255,0.05)',
              borderColor:
                w.tone === 'orange'
                  ? 'rgba(255,107,26,0.36)'
                  : w.tone === 'green'
                    ? 'rgba(34,197,94,0.3)'
                    : 'rgba(255,255,255,0.12)',
              fontSize: 10.5,
              fontFamily: 'var(--font-mono)',
            }}
          >
            {w.initials}
          </div>
          <div className="item-main">
            <div className="item-title">{w.name}</div>
            <div className="item-sub">{w.note}</div>
          </div>
          <span
            className={`tag-pill ${w.tone === 'green' ? 'green' : w.tone === 'orange' ? 'orange' : ''}`}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
          >
            <span className={`status-dot ${w.tone}`} style={{ width: 5, height: 5 }} />
            {w.status}
          </span>
        </button>
      ))}
    </>
  );
}

export function ActivityCardBody({ activity }) {
  return (
    <div className="activity-list">
      {activity.map((item) => (
        <div key={item.id} className="activity-item">
          <span className={`activity-node ${item.tone || ''}`} />
          <div className="activity-time">{item.time}</div>
          <div className="activity-text">{item.text}</div>
        </div>
      ))}
    </div>
  );
}

export function BriefingCardBody({ briefing, onOpenTomorrow }) {
  return (
    <>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11, color: 'var(--accent-orange-bright)' }}>
          <Sparkles size={12} />
          Daily Summary
        </span>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-muted)' }}>
          {briefing.slot}
        </span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 7, marginTop: 2 }}>
        {briefing.bullets.map((b, idx) => (
          <div key={idx} className="briefing-bullet">
            <span>{b}</span>
          </div>
        ))}
      </div>

      <button
        type="button"
        className="item-row clickable"
        style={{ marginTop: 'auto', justifyContent: 'space-between', background: 'rgba(255,107,26,0.09)', borderColor: 'rgba(255,107,26,0.26)' }}
        onClick={onOpenTomorrow}
      >
        <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--accent-orange-bright)' }}>
          Open Tomorrow Plan
        </span>
        <ChevronRight size={14} color="#ff8c42" />
      </button>
    </>
  );
}

export function ChatCardBody({ messages }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {messages.map((m) => (
        <div key={m.id} className={`chat-bubble ${m.role}`}>
          <div className="chat-bubble-meta">
            {m.role === 'ultron' ? 'ULTRON • ProjectX' : 'Manova'} · {m.time}
          </div>
          <div>{m.text}</div>
        </div>
      ))}
    </div>
  );
}

export function CustomCardBody({ card }) {
  const data = card.customData || {
    kpis: [
      { label: 'Active', val: '03', accent: true },
      { label: 'Queue', val: '02', accent: false },
    ],
    bars: [3, 5, 4, 6, 4, 7, 5],
    items: ['Live card created by ULTRON on command.'],
    note: 'Voice control ready: move, resize, or close anytime.',
  };

  return (
    <>
      <div className="dot-kpi-grid">
        {data.kpis.map((k) => (
          <div key={k.label} className="dot-kpi">
            <div className="dot-kpi-label">{k.label}</div>
            <div className={`dot-kpi-val ${k.accent ? 'orange' : ''}`}>{k.val}</div>
          </div>
        ))}
      </div>

      {/* DeerFlow-inspired dot-matrix activity bars */}
      <div className="dot-bars" aria-hidden="true">
        {data.bars.map((height, colIdx) => (
          <div key={colIdx} className="dot-bar-col">
            {Array.from({ length: 6 }).map((_, pipIdx) => (
              <span
                key={pipIdx}
                className={`dot-bar-pip ${pipIdx < height ? (colIdx >= 5 || pipIdx >= 4 ? 'hot' : '') : ''}`}
                style={{ opacity: pipIdx < height ? 1 : 0.14 }}
              />
            ))}
          </div>
        ))}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {data.items.map((line, i) => (
          <div key={i} className="briefing-bullet">
            <span>{line}</span>
          </div>
        ))}
      </div>

      <div
        style={{
          marginTop: 'auto',
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          fontSize: 10.5,
          color: 'var(--text-muted)',
          paddingTop: 6,
          borderTop: '1px solid rgba(255,255,255,0.06)',
        }}
      >
        <ShieldAlert size={12} color="#ff8c42" />
        <span>{data.note}</span>
      </div>
    </>
  );
}

export function LearnedModulesCardBody({ modules, onOpenModule, onForgetModule, onTeachNew }) {
  const [req, setReq] = useState('');
  const handleSubmit = (e) => {
    e.preventDefault();
    const v = req.trim();
    if (!v) return;
    onTeachNew(v);
    setReq('');
  };

  return (
    <>
      {modules.length === 0 ? (
        <div style={{ padding: '14px 6px', textAlign: 'center', color: 'var(--text-muted)', fontSize: 12, lineHeight: 1.45 }}>
          No custom modules learned yet. Ask ULTRON for anything — <em>"cricket score"</em>, <em>"F1 score"</em>, <em>"weather"</em>, <em>"crypto chart"</em>, <em>"timer"</em> — and he'll code & install it with your OK.
        </div>
      ) : (
        modules.map((m) => (
          <div key={m.id} className="item-row" style={{ gap: 8 }}>
            <button
              type="button"
              className="item-main"
              style={{ textAlign: 'left', cursor: 'pointer' }}
              onClick={() => onOpenModule(m.id)}
            >
              <div className="item-title">{m.name}</div>
              <div className="item-sub">
                v{m.version || 1} • {m.externalHosts?.length ? m.externalHosts[0] : 'Sandbox local'}
              </div>
            </button>
            <button
              type="button"
              className="tag-pill orange"
              style={{ cursor: 'pointer' }}
              onClick={() => onOpenModule(m.id)}
            >
              Open
            </button>
            <button
              type="button"
              className="card-ctrl-btn close"
              onClick={() => onForgetModule(m.id)}
              aria-label={`Forget ${m.name}`}
              title="Forget module"
            >
              ×
            </button>
          </div>
        ))
      )}

      <form className="inline-add" onSubmit={handleSubmit}>
        <input
          type="text"
          value={req}
          onChange={(e) => setReq(e.target.value)}
          placeholder="Teach new skill… (e.g. cricket score)"
          aria-label="Teach ULTRON a new module"
        />
        <button type="submit">Build</button>
      </form>
    </>
  );
}
