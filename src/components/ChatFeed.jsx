import React, { useEffect, useRef } from 'react';
import { ChevronDown, ChevronUp, ExternalLink, Plug, Sparkles, Trash2 } from 'lucide-react';

/**
 * Compact Always-Visible Conversation Strip
 * - Stays sleek (last 2 messages by default) so the 3D engine stays clean!
 * - Shows honest status dot + 1-tap "Connect AI" setup trigger when local.
 */
export default function ChatFeed({
  messages,
  expanded,
  onToggleExpand,
  onClear,
  aiState = 'local', // 'live' | 'needs-auth' | 'cors-blocked' | 'offline' | 'local'
  isThinking,
  onReviewPending,
  onOpenAiSetup,
}) {
  const scrollRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isThinking, expanded]);

  const visibleMessages = expanded ? messages : messages.slice(-2);
  const statusLabel =
    aiState === 'live'
      ? 'LIVE AI • Phase 9 Connected'
      : aiState === 'needs-auth'
        ? 'Local Rules • Sign in for Live AI'
        : aiState === 'cors-blocked'
          ? 'Local Rules • Switch to pages.dev'
          : 'Local Rules';

  return (
    <div className={`chat-feed-shell ${expanded ? 'expanded' : ''}`} aria-label="ULTRON Conversation">
      <div className="chat-feed-bar">
        <div className="chat-feed-status">
          <span className={`status-dot ${aiState === 'live' ? 'green' : 'orange'}`} style={{ width: 6, height: 6 }} />
          <span>{statusLabel}</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          {aiState !== 'live' && onOpenAiSetup && (
            <button type="button" id="connect-ai-btn" className="chat-mini-btn connect" onClick={onOpenAiSetup}>
              <Plug size={10} />
              <span>Connect AI</span>
            </button>
          )}
          <button type="button" className="chat-mini-btn" onClick={onToggleExpand} title={expanded ? 'Compact' : 'Expand history'}>
            {expanded ? <ChevronDown size={13} /> : <ChevronUp size={13} />}
            <span>{expanded ? 'Hide' : `${messages.length}`}</span>
          </button>
          {messages.length > 1 && (
            <button type="button" className="chat-mini-btn" onClick={onClear} title="Clear chat" aria-label="Clear chat">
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
                <a href={m.link.url} target="_blank" rel="noopener noreferrer" className="feed-action-chip">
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
