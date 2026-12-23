import React from 'react';
import {
  ArrowUp,
  Blocks,
  CheckSquare,
  Mic,
  MicOff,
  MonitorUp,
  Plus,
  ShieldCheck,
  Volume2,
  VolumeX,
} from 'lucide-react';

export default function BottomDock({
  input,
  onInputChange,
  onSubmit,
  listening,
  speechSupported,
  onToggleMic,
  voiceReplyEnabled,
  onToggleVoiceReply,
  pendingCount,
  taskCount,
  learnedCount,
  awayMode,
  statusText,
  lastReply,
  pendingReviewId,
  onReviewPending,
  onQuickApprovals,
  onQuickTasks,
  onQuickLearned,
  onToggleAway,
  onQuickSpawn,
  inputRef,
}) {
  return (
    <div className="dock-wrapper">
      {/* Compact Tanglish reply toast pill (+ instant Review & Install CTA when a new module is drafted!) */}
      {lastReply && (
        <div className="ultron-reply-toast" role="status" aria-live="polite">
          <span className="toast-tag">ULTRON</span>
          <span style={{ flex: 1, minWidth: 0 }}>{lastReply}</span>
          {pendingReviewId && (
            <button
              type="button"
              id="toast-review-install-btn"
              className="toast-action-btn"
              onClick={() => onReviewPending(pendingReviewId)}
            >
              Review &amp; Install
            </button>
          )}
        </div>
      )}

      {/* Primary Mic + Typing Glass Dock */}
      <form
        className={`dock-bar ${listening ? 'listening' : ''}`}
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit(input);
        }}
      >
        <div className="dock-orb" aria-hidden="true">
          U
        </div>

        <button
          type="button"
          className="dock-plus"
          onClick={onQuickSpawn}
          title="Open cards manager"
          aria-label="Open cards manager"
        >
          <Plus size={16} />
        </button>

        <input
          ref={inputRef}
          id="ultron-command-input"
          type="text"
          className="dock-input"
          value={input}
          onChange={(e) => onInputChange(e.target.value)}
          placeholder={listening ? 'Listening…' : 'Ask ULTRON anything…'}
          aria-label="Command or message ULTRON"
        />

        <button
          type="button"
          className={`dock-icon-btn ${voiceReplyEnabled ? 'speaking' : ''}`}
          onClick={onToggleVoiceReply}
          title={voiceReplyEnabled ? 'Mute ULTRON voice replies' : 'Enable ULTRON voice replies'}
          aria-label={voiceReplyEnabled ? 'Mute voice replies' : 'Enable voice replies'}
        >
          {voiceReplyEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
        </button>

        <button
          type="button"
          id="ultron-mic-btn"
          className={`dock-icon-btn ${listening ? 'listening' : ''}`}
          onClick={onToggleMic}
          title={
            speechSupported
              ? listening
                ? 'Stop listening'
                : 'Voice command (Web Speech API)'
              : 'Voice recognition not supported in this browser'
          }
          aria-label={listening ? 'Stop voice input' : 'Start voice input'}
        >
          {listening ? <MicOff size={16} /> : <Mic size={16} />}
        </button>

        <button type="submit" id="ultron-send-btn" className="dock-send-btn">
          <span>Send</span>
          <ArrowUp size={14} strokeWidth={2.5} />
        </button>
      </form>

      {/* Clean Generic Quick Control Pills (NO hardcoded example cards!) */}
      <div className="quick-row">
        <button type="button" id="quick-approvals-btn" className="quick-pill" onClick={onQuickApprovals}>
          <ShieldCheck size={14} color="#ff8c42" />
          <span>Approvals</span>
          <span className="quick-pill-count">{pendingCount}</span>
        </button>

        <button type="button" id="quick-tasks-btn" className="quick-pill" onClick={onQuickTasks}>
          <CheckSquare size={14} />
          <span>Tasks</span>
          <span className="quick-pill-count" style={{ background: 'rgba(255,255,255,0.16)', color: '#fff' }}>
            {taskCount}
          </span>
        </button>

        <button type="button" id="quick-learned-btn" className="quick-pill" onClick={onQuickLearned}>
          <Blocks size={14} color="#38bdf8" />
          <span>Learned</span>
          <span className="quick-pill-count" style={{ background: 'rgba(56,189,248,0.2)', color: '#7dd3fc' }}>
            {learnedCount}
          </span>
        </button>

        <button
          type="button"
          id="quick-takeover-btn"
          className={`quick-pill ${awayMode ? 'active-mode' : ''}`}
          onClick={onToggleAway}
        >
          <MonitorUp size={14} color={awayMode ? '#ff8c42' : undefined} />
          <span>{awayMode ? 'Auto ON' : 'Take over'}</span>
        </button>

        <div className="dock-status-label">
          <span>{statusText}</span>
          <span className="dock-status-dots" aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
        </div>
      </div>
    </div>
  );
}
