import React, { useRef, useState } from 'react';
import { ChevronRight, Minus, Maximize2, X } from 'lucide-react';

/**
 * Draggable, Resizable, Minimizable, Closeable Frosted Glass Card.
 * Uses percentage-based desktop geometry so cards adapt gracefully to every
 * viewport size while never pushing off-screen.
 */
export default function FloatingCard({
  card,
  badge,
  liveDot = false,
  actionLabel,
  onAction,
  onFocus,
  onUpdate,
  onClose,
  isHighlighted = false,
  isMobile = false,
  children,
}) {
  const [interacting, setInteracting] = useState(false);
  const dragStateRef = useRef(null);

  const handleDragStart = (e) => {
    if (isMobile) return;
    if (e.target.closest('button')) return;
    e.preventDefault();
    onFocus(card.id);

    const startX = e.clientX;
    const startY = e.clientY;
    const initX = card.x;
    const initY = card.y;
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    setInteracting(true);
    dragStateRef.current = { mode: 'drag' };

    const handleMove = (ev) => {
      const dxPct = ((ev.clientX - startX) / vw) * 100;
      const dyPct = ((ev.clientY - startY) / vh) * 100;
      const nextX = Math.max(0.8, Math.min(99.2 - card.w, initX + dxPct));
      const nextY = Math.max(7.5, Math.min(82, initY + dyPct));
      onUpdate(card.id, { x: nextX, y: nextY });
    };

    const handleUp = () => {
      setInteracting(false);
      dragStateRef.current = null;
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
  };

  const handleResizeStart = (e) => {
    if (isMobile) return;
    e.preventDefault();
    e.stopPropagation();
    onFocus(card.id);

    const startX = e.clientX;
    const startY = e.clientY;
    const initW = card.w;
    const initH = card.h;
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    setInteracting(true);
    const handleMove = (ev) => {
      const dwPct = ((ev.clientX - startX) / vw) * 100;
      const dhPct = ((ev.clientY - startY) / vh) * 100;
      const nextW = Math.max(16, Math.min(48, initW + dwPct));
      const nextH = Math.max(16, Math.min(72, initH + dhPct));
      onUpdate(card.id, { w: nextW, h: nextH, isMinimized: false });
    };

    const handleUp = () => {
      setInteracting(false);
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
  };

  const style = isMobile
    ? undefined
    : {
        left: `${card.x}%`,
        top: `${card.y}%`,
        width: `${card.w}%`,
        height: card.isMinimized ? 'auto' : `${card.h}%`,
        zIndex: card.z || 20,
      };

  return (
    <section
      id={`card-${card.id}`}
      className={[
        'floating-card',
        isMobile ? 'mobile-card-shell' : '',
        interacting ? 'interacting' : '',
        card.isMinimized ? 'minimized' : '',
        isHighlighted ? 'highlight-pulse' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      style={style}
      onPointerDown={() => onFocus(card.id)}
      aria-label={card.title}
    >
      <div className="card-header" onPointerDown={handleDragStart}>
        <div className="card-title-group">
          <span className="card-title">{card.title}</span>
          {badge !== undefined && badge !== null && <span className="card-count">{badge}</span>}
          {liveDot && <span className="card-live-dot" aria-label="Live" />}
        </div>

        <div className="card-controls">
          {actionLabel && onAction && (
            <button type="button" className="card-link-btn" onClick={onAction}>
              {actionLabel}
              <ChevronRight size={12} />
            </button>
          )}
          <button
            type="button"
            className="card-ctrl-btn"
            onClick={() => onUpdate(card.id, { isMinimized: !card.isMinimized })}
            aria-label={card.isMinimized ? `Restore ${card.title}` : `Minimize ${card.title}`}
            title={card.isMinimized ? 'Restore' : 'Minimize'}
          >
            {card.isMinimized ? <Maximize2 size={12} /> : <Minus size={13} />}
          </button>
          <button
            type="button"
            className="card-ctrl-btn close"
            onClick={() => onClose(card.id)}
            aria-label={`Close ${card.title}`}
            title="Close card"
          >
            <X size={13} />
          </button>
        </div>
      </div>

      {!card.isMinimized && <div className="card-body scroll-area">{children}</div>}

      {!isMobile && !card.isMinimized && (
        <div
          className="card-resize-handle"
          onPointerDown={handleResizeStart}
          role="separator"
          aria-label={`Resize ${card.title}`}
          title="Drag to resize"
        >
          <div className="card-resize-grip" />
        </div>
      )}
    </section>
  );
}
