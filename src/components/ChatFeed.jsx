import React, { useEffect, useRef } from 'react';
import { ChevronDown, ChevronUp, ExternalLink, Sparkles, Trash2 } from 'lucide-react';

/**
 * Always-Visible Minimal Conversation Feed (directly above the bottom dock)
 * ----------------------------------------------------------------------------
 * Replies NEVER disappear after a few seconds — Manova always sees what he
 * asked, ULTRON's reply, clickable external links (e.g. Open YouTube),
 * Review & Install module buttons, and honest LIVE AI vs LOCAL badge.
 */
export default function ChatFeed({
  messages,
  expanded,
  onToggleExpand,
  onClear,
  aiOnline,
  isThinking,
  onReviewPending,
}) {
  const scrollRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isThinking, expanded]);

  const visibleMessages = expanded ? messages : messages.slice(-3);

  return (
    <div className={`chat-feed-shell ${expanded ? 'expanded' : ''}`} aria-label="ULTRON Conversation">
      <div className="chat-feed-bar">
        <div className="chat-feed-status">
          <span className={`status-dot ${aiOnline ? 'green' : 'orange'}`} style={{ width: 6, height: 6 }} />
          <span>{aiOnline ? 'LIVE AI • Phase 9 Connected' : 'Local Engine • Smart Rules'}</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <button type="button" className="chat-mini-btn" onClick={onToggleExpand} title={expanded ? 'Compact chat' : 'Expand full chat'}>
            {expanded ? <ChevronDown size={13} /> : <ChevronUp size={13} />}
            <span>{expanded ? 'Compact' : `History (${messages.length})`}</span>
          </button>
          {messages.length > 1 && (
            <button type="button" className="chat-mini-btn" onClick={onClear} title="Clear visible chat" aria-label="Clear chat">
              <Trash2 size={11} />
            </button>
          )}
        </div>
      </div>

      <div ref={scrollRef} className="chat-feed-list scroll-area">
        {visibleMessages.map((m) => (
          <div key={m.id} className={`feed-msg ${m.role}`}>
            <span className="feed-role">{m.role === 'user' ? 'YOU' : 'ULTRON'}</span>
            <div className="feed-body">
              <span>{m.text}</span>
              {m.link && (
                <a
                  href={m.link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="feed-action-chip"
                >
                  <span>{m.link.label}</span>
                  <ExternalLink size={11} />
                </a>
              )}
              {m.reviewApprovalId && (
                <button
                  type="button"
                  id="toast-review-install-btn"
                  className="feed-action-chip orange"
                  onClick={() => onReviewPending(m.reviewApprovalId)}
                >
                  <Sparkles size={11} />
                  <span>Review &amp; Install</span>
                </button>
              )}
            </div>
          </div>
        ))}
        {isThinking && (
          <div className="feed-msg ultron">
            <span className="feed-role">ULTRON</span>
            <div className="feed-body" style={{ color: 'var(--accent-orange-bright)' }}>
              Thinking…
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
