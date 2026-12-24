import React, { useEffect, useState } from 'react';
import { Bell, LayoutGrid, Radio } from 'lucide-react';
import { PROJECTX_META } from '../data/demoData';

export default function TopBar({
  pendingCount,
  awayMode,
  drawerOpen,
  onToggleDrawer,
  onOpenApprovals,
  onToggleAway,
  userEmail,
  onOpenAuth,
}) {
  const [nowStr, setNowStr] = useState('');

  useEffect(() => {
    const updateClock = () => {
      try {
        const d = new Date();
        const datePart = new Intl.DateTimeFormat('en-IN', {
          timeZone: 'Asia/Kolkata',
          weekday: 'short',
          day: 'numeric',
          month: 'short',
        }).format(d);
        const timePart = new Intl.DateTimeFormat('en-IN', {
          timeZone: 'Asia/Kolkata',
          hour: '2-digit',
          minute: '2-digit',
          hour12: true,
        }).format(d);
        setNowStr(`${datePart} • ${timePart} IST`);
      } catch {
        setNowStr('IST Live');
      }
    };
    updateClock();
    const id = setInterval(updateClock, 15000);
    return () => clearInterval(id);
  }, []);

  const isPartner = userEmail?.toLowerCase() === 'santhiyaroser@gmail.com';
  const displayName = isPartner ? 'Partner' : PROJECTX_META.owner;
  const avatarLetter = isPartner ? 'P' : 'M';

  return (
    <header className="top-bar">
      {/* Brand Lockup — NO separate navigation tabs! */}
      <div className="brand-lockup">
        <div className="brand-mark" aria-hidden="true">
          <div className="brand-mark-inner" />
        </div>
        <div>
          <h1 className="brand-title">
            ULTR<span>O</span>N
          </h1>
          <div className="brand-subtitle">by {PROJECTX_META.org}</div>
        </div>
      </div>

      {/* Live Mode Indicator — 24/7 Living JARVIS Partner (No office filler) */}
      <button
        type="button"
        id="mode-toggle-top"
        className={`top-center-status ${awayMode ? 'away' : ''}`}
        onClick={onToggleAway}
        title="Click to toggle manual Autonomous mode"
      >
        <span className="mode-dot" />
        {awayMode ? (
          <>
            <Radio size={12} color="#ff8c42" />
            <span>Autonomous Active • Hard Lock ON</span>
          </>
        ) : (
          <span>JARVIS Core • 24/7 • All Projects</span>
        )}
      </button>

      {/* Right Utility Controls */}
      <div className="top-actions">
        <span className="clock-readout">{nowStr}</span>

        <button
          type="button"
          id="cards-drawer-btn"
          className={`icon-chip ${drawerOpen ? 'active' : ''}`}
          onClick={onToggleDrawer}
          aria-label="Manage floating cards"
          title="Open / restore floating cards"
        >
          <LayoutGrid size={15} />
          <span className="hide-xs">Cards</span>
        </button>

        <button
          type="button"
          id="top-approvals-bell"
          className="icon-chip"
          onClick={onOpenApprovals}
          aria-label={`${pendingCount} pending approvals`}
          title="Show pending approvals overlay"
        >
          <Bell size={15} />
          {pendingCount > 0 && <span className="notif-badge">{pendingCount}</span>}
        </button>

        <button
          type="button"
          id="top-auth-btn"
          className="owner-chip"
          onClick={onOpenAuth}
          title={userEmail ? `Signed in as ${userEmail}` : 'Sign in to P003 Live AI'}
        >
          <div className="owner-avatar" style={userEmail ? { boxShadow: '0 0 12px rgba(34,197,94,0.45)' } : undefined}>
            {avatarLetter}
          </div>
          <div className="owner-meta">
            <span>{displayName}</span>
            <span className="owner-role" style={userEmail ? { color: '#4ade80' } : undefined}>
              {userEmail ? 'Connected' : 'Sign In'}
            </span>
          </div>
        </button>
      </div>
    </header>
  );
}
