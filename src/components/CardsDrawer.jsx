import React from 'react';
import { Eye, EyeOff, Plus, RotateCcw, Sparkles } from 'lucide-react';

export default function CardsDrawer({
  cards,
  onToggleCard,
  onResetLayout,
  onFocusEngine,
  onQuickCreate,
  onClose,
}) {
  return (
    <div className="cards-popover" role="dialog" aria-label="Manage Floating Cards">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span className="card-title">Floating Cards</span>
        <button type="button" className="card-link-btn" onClick={onClose}>
          Close
        </button>
      </div>

      <div className="popover-grid">
        {cards.map((card) => (
          <button
            key={card.id}
            type="button"
            className={`popover-chip ${card.isOpen ? 'open' : ''}`}
            onClick={() => onToggleCard(card.id)}
          >
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {card.title.replace('Pending ', '')}
            </span>
            {card.isOpen ? <Eye size={12} color="#ff8c42" /> : <EyeOff size={12} />}
          </button>
        ))}
      </div>

      <div style={{ borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: 9, display: 'flex', flexDirection: 'column', gap: 6 }}>
        <span className="overlay-eyebrow" style={{ fontSize: 9.5 }}>
          Ultron Spawn Card
        </span>
        <div className="popover-grid">
          {['Sales', 'Marketing', 'Research', 'Memory', 'Tomorrow Plan'].map((name) => (
            <button
              key={name}
              type="button"
              className="popover-chip"
              onClick={() => onQuickCreate(name)}
            >
              <span>{name}</span>
              <Plus size={12} color="#ff8c42" />
            </button>
          ))}
        </div>
      </div>

      <div style={{ display: 'flex', gap: 6, borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: 9 }}>
        <button type="button" className="popover-chip" style={{ flex: 1, justifyContent: 'center' }} onClick={onFocusEngine}>
          <Sparkles size={12} />
          <span>Focus Engine</span>
        </button>
        <button type="button" className="popover-chip" style={{ flex: 1, justifyContent: 'center' }} onClick={onResetLayout}>
          <RotateCcw size={12} />
          <span>Reset</span>
        </button>
      </div>
    </div>
  );
}
