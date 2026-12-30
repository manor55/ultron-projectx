import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import EngineCore from './components/EngineCore';
import TopBar from './components/TopBar';
import FloatingCard from './components/FloatingCard';
import CardsDrawer from './components/CardsDrawer';
import ApprovalsOverlay from './components/ApprovalsOverlay';
import BottomDock from './components/BottomDock';
import ChatFeed from './components/ChatFeed';
import ModuleSandbox from './components/ModuleSandbox';
import AuthGate from './components/AuthGate';
import {
  ActivityCardBody,
  ApprovalsCardBody,
  BriefingCardBody,
  ChatCardBody,
  CustomCardBody,
  LeadsCardBody,
  LearnedModulesCardBody,
  ProjectsCardBody,
  TasksCardBody,
  WorkersCardBody,
} from './components/CardContents';
import {
  INITIAL_ACTIVITY,
  INITIAL_APPROVALS,
  INITIAL_BRIEFING,
  INITIAL_LEADS,
  INITIAL_PROJECTS,
  INITIAL_TASKS,
  INITIAL_WORKERS,
} from './data/demoData';
import { DEFAULT_CARD_LAYOUTS, POSITION_SLOTS } from './data/cardDefaults';
import { parseUltronCommand } from './lib/commandEngine';
import {
  applyNaturalEditToModule,
  MODULES_STORAGE_KEY,
  scanModuleSafety,
  synthesizeModule,
} from './lib/moduleEngine';
import {
  checkBackendHealth,
  generateModuleWithAI,
  sendChatMessage,
  triggerAutonomousRun,
} from './lib/api';
import {
  createSupabaseLead,
  createSupabaseTask,
  getActiveSession,
  getSupabaseClient,
  loadP003Workspace,
  updateSupabaseApproval,
  updateSupabaseTaskDone,
} from './lib/supabase';

const STORAGE_KEY = 'ultron_projectx_layout_v5';

function getTimeIST() {
  try {
    return (
      new Intl.DateTimeFormat('en-IN', {
        timeZone: 'Asia/Kolkata',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }).format(new Date()) + ' IST'
    );
  } catch {
    return 'Now';
  }
}

function PcLiveBody({ session }) {
  const [frame, setFrame] = useState(null);
  const base = 'https://jarvis-backend-production-a997ede9.up.railway.app';
  const call = async (path, opts = {}) => {
    const r = await fetch(`${base}${path}`, { ...opts, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session?.access_token || ''}` } });
    return r.ok ? r.json() : null;
  };
  useEffect(() => {
    let alive = true;
    const tick = async () => { const f = await call('/api/pc/frame'); if (alive && f) setFrame(f); };
    tick();
    const id = setInterval(tick, 2000);
    return () => { alive = false; clearInterval(id); };
  }, [session]);
  const control = (action) => call('/api/pc/control', { method: 'POST', body: JSON.stringify({ action }) });
  if (!frame?.image) return <div>Sir, PC agent innum connect aagala. Unga PC-la ultron_pc_agent.py run pannunga.</div>;
  return (
    <div>
      <div>{frame.title} — {frame.age_seconds}s ago</div>
      <img alt="Ultron PC" style={{ width: '100%', borderRadius: 12 }} src={`data:image/jpeg;base64,${frame.image}`} />
      <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
        <button onClick={() => control('pause')}>Pause</button>
        <button onClick={() => control('resume')}>Resume</button>
        <button onClick={() => control('stop')}>Stop</button>
      </div>
    </div>
  );
}

export default function App() {
  const [cards, setCards] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed.map((c) => c.id === 'activity' ? { ...c, title: 'Ultron PC Logs' } : c);
      }
    } catch {
      // ignore
    }
    return DEFAULT_CARD_LAYOUTS;
  });

  const [learnedModules, setLearnedModules] = useState(() => {
    try {
      const saved = localStorage.getItem(MODULES_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return [];
  });

  const [approvals, setApprovals] = useState(INITIAL_APPROVALS);
  const [tasks, setTasks] = useState(INITIAL_TASKS);
  const [leads, setLeads] = useState(INITIAL_LEADS);
  const [projects, setProjects] = useState(INITIAL_PROJECTS);
  const [briefing, setBriefing] = useState(INITIAL_BRIEFING);
  const [workers, setWorkers] = useState(INITIAL_WORKERS);
  const [activity, setActivity] = useState(INITIAL_ACTIVITY);
  const [chatLogOpen, setChatLogOpen] = useState(false);
  const [chatLogSize, setChatLogSize] = useState('full');
  const [chatSize, setChatSize] = useState('half');
  const [viewMode, setViewMode] = useState('workspace');
  const lastSubmitRef = React.useRef(0);
  const chatScrollRef = React.useRef(null);
  const submitOnce = (text) => { const now = Date.now(); if (now - lastSubmitRef.current < 800) return; lastSubmitRef.current = now; executeCommand(text); };
  const [messages, setMessages] = useState(() => {
    try { return JSON.parse(localStorage.getItem('ultron-messages-v1') || '[]'); } catch { return []; }
  });

  const [session, setSession] = useState(null);
  const [projectId, setProjectId] = useState(null);
  const [conversationId, setConversationId] = useState(null);
  const [aiState, setAiState] = useState('local'); // 'live' | 'needs-auth' | 'cors-blocked' | 'offline' | 'local'
  const [aiSetupOpen, setAiSetupOpen] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  const [chatExpanded, setChatExpanded] = useState(false);

  const [awayMode, setAwayMode] = useState(false);
  const [engineMode, setEngineMode] = useState('thinking');
  const [selectedPartId, setSelectedPartId] = useState(null);
  const [resetOrbitSignal, setResetOrbitSignal] = useState(0);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [overlayOpen, setOverlayOpen] = useState(false);
  const [selectedApprovalId, setSelectedApprovalId] = useState(null);
  const [highlightedCardId, setHighlightedCardId] = useState(null);

  const [input, setInput] = useState('');
  const [listening, setListening] = useState(false);
  const [voiceReplyEnabled, setVoiceReplyEnabled] = useState(false);
  const [isMobile, setIsMobile] = useState(() => window.innerWidth < 960);

  const inputRef = useRef(null);
  const recognitionRef = useRef(null);
  const zCounterRef = useRef(40);

  const speechSupported =
    typeof window !== 'undefined' &&
    Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);

  const syncFromSupabase = useCallback(async (activeSession) => {
    const health = await checkBackendHealth(Boolean(activeSession));
    if (health?.state) setAiState(health.state);
    if (!activeSession) return;

    const ws = await loadP003Workspace(activeSession);
    if (!ws) return;
    if (ws.projectId) setProjectId(ws.projectId);
    if (ws.conversationId) setConversationId(ws.conversationId);
    if (ws.projects?.length) setProjects(ws.projects);
    if (ws.messages?.length) setMessages((prev) => { const seen = new Set(ws.messages.map((m) => `${m.role}|${String(m.text).split('[SCREEN')[0].trim()}`)); const recent = prev.filter((m) => m.ts && Date.now() - Date.parse(m.ts) < 300000 && !seen.has(`${m.role}|${String(m.text).split('[SCREEN')[0].trim()}`)); return [...ws.messages, ...recent].sort((a,b)=>String(a.ts||'').localeCompare(String(b.ts||''))).slice(-500); });
    if (ws.tasks) setTasks(ws.tasks);
    if (ws.leads) setLeads(ws.leads);
    if (ws.approvals) setApprovals(ws.approvals);
    if (ws.activity?.length) setActivity(ws.activity);
    if (ws.briefingBullets?.length) {
      setBriefing((prev) => ({ ...prev, slot: 'P003 Live', bullets: ws.briefingBullets }));
    }
  }, []);

  // Auto-restore persistent Supabase session & probe Render backend on mount
  useEffect(() => {
    let alive = true;
    (async () => {
      const existing = await getActiveSession();
      if (!alive) return;
      setSession(existing);
      setAuthChecked(true);
      await syncFromSupabase(existing);
    })();

    const sb = getSupabaseClient();
    const sub = sb?.auth?.onAuthStateChange((_ev, nextSession) => {
      if (!alive) return;
      setSession(nextSession);
      syncFromSupabase(nextSession);
    });

    return () => {
      alive = false;
      sub?.data?.subscription?.unsubscribe?.();
    };
  }, [syncFromSupabase]);
  React.useEffect(() => { const el = chatScrollRef.current; if (el) el.scrollTop = el.scrollHeight; }, [messages, viewMode]);

  React.useEffect(() => { const id = setInterval(() => { if (session) syncFromSupabase(session); }, 20000); return () => clearInterval(id); }, [session]);


  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cards));
    } catch {
      // ignore
    }
  }, [cards]);

  useEffect(() => {
    try { localStorage.setItem('ultron-messages-v1', JSON.stringify(messages.slice(-500))); } catch {}
  }, [messages]);

  useEffect(() => {
    try {
      localStorage.setItem(MODULES_STORAGE_KEY, JSON.stringify(learnedModules));
    } catch {
      // ignore
    }
  }, [learnedModules]);

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 960);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const speakIfEnabled = useCallback(
    (text) => {
      if (voiceReplyEnabled && typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
          const utter = new SpeechSynthesisUtterance(text);
          utter.lang = 'en-IN';
          utter.rate = 1.04;
          window.speechSynthesis.speak(utter);
        } catch {
          // ignore
        }
      }
    },
    [voiceReplyEnabled]
  );

  const pushMessage = useCallback(
    (text, extras = {}) => {
      setMessages((prev) => [
        ...prev.slice(-499),
        { id: `a-${Date.now()}-${Math.random()}`, ts: new Date().toISOString(), role: 'ultron', time: getTimeIST(), text, ...extras },
      ]);
      speakIfEnabled(text);
    },
    [speakIfEnabled]
  );

  const pushActivity = useCallback((text, tone = 'orange') => {
    setActivity((prev) => [
      { id: `act-${Date.now()}`, time: getTimeIST(), text, tone },
      ...prev.slice(0, 14),
    ]);
  }, []);

  const flashHighlight = useCallback((cardId) => {
    setHighlightedCardId(cardId);
    setTimeout(() => setHighlightedCardId((cur) => (cur === cardId ? null : cur)), 950);
  }, []);

  const focusCard = useCallback((cardId) => {
    zCounterRef.current += 1;
    const nextZ = zCounterRef.current;
    setCards((prev) => prev.map((c) => (c.id === cardId ? { ...c, z: nextZ } : c)));
  }, []);

  const updateCard = useCallback((cardId, patch) => {
    setCards((prev) => prev.map((c) => (c.id === cardId ? { ...c, ...patch } : c)));
  }, []);

  const closeCard = useCallback((cardId) => {
    setCards((prev) => prev.map((c) => (c.id === cardId ? { ...c, isOpen: false } : c)));
  }, []);

  const mountModuleCard = useCallback(
    (mod, coords = null, size = null) => {
      zCounterRef.current += 1;
      const nextZ = zCounterRef.current;
      const x = coords?.x ?? 76;
      const y = coords?.y ?? 10;
      const w = size?.w ?? 22.8;
      const h = size?.h ?? 37;

      setCards((prev) => {
        const exists = prev.find((c) => c.id === mod.id);
        if (exists) {
          return prev.map((c) =>
            c.id === mod.id
              ? {
                  ...c,
                  title: mod.name,
                  isOpen: true,
                  isMinimized: false,
                  ...(coords ? { x, y } : {}),
                  ...(size ? { w, h } : {}),
                  z: nextZ,
                }
              : c
          );
        }
        return [
          ...prev,
          { id: mod.id, type: 'module', moduleId: mod.id, title: mod.name, isOpen: true, isMinimized: false, x, y, w, h, z: nextZ },
        ];
      });
      flashHighlight(mod.id);
    },
    [flashHighlight]
  );

  const proposeNewModule = useCallback(
    async (requestText, coords = POSITION_SLOTS['top right'], size = { w: 22.8, h: 37 }, placementDesc = 'right') => {
      let mod = null;
      if (aiState === 'live') {
        try {
          const aiRes = await generateModuleWithAI(requestText, { projectId, conversationId });
          if (aiRes && typeof aiRes.code === 'string' && scanModuleSafety(aiRes.code).safe) {
            mod = {
              id: `mod-ai-${Date.now()}`,
              slug: `ai-${Date.now()}`,
              name: aiRes.name || 'AI Widget',
              description: requestText,
              keywords: requestText.toLowerCase().split(/\s+/).filter((w) => w.length > 2),
              externalHosts: [],
              source: 'ai-generated',
              version: 1,
              code: aiRes.code,
              history: [],
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            };
          }
        } catch {
          // fallback cleanly
        }
      }
      if (!mod) mod = synthesizeModule(requestText);

      const safety = scanModuleSafety(mod.code);
      if (!safety.safe) {
        pushMessage(`Blocked unsafe generated code: ${safety.issues.join(', ')}`);
        return;
      }

      const aprId = `apr-mod-${Date.now()}`;
      setApprovals((prev) => [
        {
          id: aprId,
          title: `Install Module — ${mod.name}`,
          shortHeading: `Install — ${mod.name}`,
          subtitle: `Self-coded widget • Place ${placementDesc}`,
          type: 'module',
          channel: 'Sandboxed iframe',
          risk: mod.externalHosts?.length ? 'Medium • External Read API' : 'Low • Offline Sandbox',
          project: 'ULTRON Self-Learn',
          createdAt: getTimeIST(),
          status: 'pending',
          draft: mod.code,
          modulePayload: mod,
          targetCoords: coords,
          targetSize: size,
        },
        ...prev,
      ]);
      pushActivity(`ULTRON coded module — ${mod.name} (awaiting OK)`, 'orange');
      pushMessage(`New module coded: "${mod.name}". Tap Review & Install to inspect code and mount it (${placementDesc}).`, {
        reviewApprovalId: aprId,
      });
    },
    [aiState, conversationId, projectId, pushActivity, pushMessage]
  );

  const proposeModuleEdit = useCallback(
    (mod, nextCode, summary) => {
      const safety = scanModuleSafety(nextCode);
      if (!safety.safe) {
        pushMessage(`Blocked unsafe edit: ${safety.issues.join(', ')}`);
        return;
      }
      const updated = {
        ...mod,
        code: nextCode,
        version: (mod.version || 1) + 1,
        source: 'self-edited',
        history: [{ version: mod.version || 1, code: mod.code, savedAt: new Date().toISOString() }, ...(mod.history || []).slice(0, 5)],
        updatedAt: new Date().toISOString(),
      };
      const aprId = `apr-edit-${Date.now()}`;
      setApprovals((prev) => [
        {
          id: aprId,
          title: `Update Module — ${mod.name} (v${updated.version})`,
          shortHeading: `Update — ${mod.name} v${updated.version}`,
          subtitle: summary,
          type: 'module-edit',
          channel: 'Sandboxed iframe',
          risk: 'Low • Rollback Available',
          project: 'ULTRON Self-Edit',
          createdAt: getTimeIST(),
          status: 'pending',
          draft: updated.code,
          modulePayload: updated,
        },
        ...prev,
      ]);
      pushActivity(`Drafted edit — ${mod.name} v${updated.version}`, 'blue');
      pushMessage(`Update ready for "${mod.name}" (${summary}).`, { reviewApprovalId: aprId });
    },
    [pushActivity, pushMessage]
  );

  const rollbackModule = useCallback(
    (moduleId) => {
      setLearnedModules((prev) =>
        prev.map((m) => {
          if (m.id !== moduleId || !m.history?.length) return m;
          const [last, ...rest] = m.history;
          pushActivity(`Rolled back ${m.name} → v${last.version}`, 'blue');
          pushMessage(`Rolled back "${m.name}" to v${last.version}.`);
          return { ...m, code: last.code, version: last.version, history: rest, updatedAt: new Date().toISOString() };
        })
      );
    },
    [pushActivity, pushMessage]
  );

  const forgetModule = useCallback(
    (moduleId) => {
      const target = learnedModules.find((m) => m.id === moduleId);
      setLearnedModules((prev) => prev.filter((m) => m.id !== moduleId));
      setCards((prev) => prev.filter((c) => c.id !== moduleId));
      if (target) {
        pushActivity(`Forgot module — ${target.name}`, 'muted');
        pushMessage(`Removed "${target.name}" from learned memory.`);
      }
    },
    [learnedModules, pushActivity, pushMessage]
  );

  const handleApprove = useCallback(
    async (id) => {
      const target = approvals.find((a) => a.id === id);
      if (!target) return;
      if (session && !String(id).startsWith('apr-')) {
        await updateSupabaseApproval(id, 'approved').catch(() => {});
      }
      setApprovals((prev) => prev.map((a) => (a.id === id ? { ...a, status: 'approved' } : a)));
      setSelectedApprovalId(null);

      if ((target.type === 'module' || target.type === 'module-edit') && target.modulePayload) {
        const mod = target.modulePayload;
        setLearnedModules((prev) => {
          const exists = prev.some((m) => m.id === mod.id);
          return exists ? prev.map((m) => (m.id === mod.id ? mod : m)) : [mod, ...prev];
        });
        setOverlayOpen(false);
        mountModuleCard(mod, target.targetCoords || null, target.targetSize || null);
        pushActivity(`Installed module — ${mod.name} (v${mod.version})`, 'green');
        pushMessage(`Installed & learned "${mod.name}" v${mod.version}. Live inside sandbox.`);
      } else {
        pushActivity(`Approved (locked queue) — ${target.shortHeading}`, 'green');
        pushMessage(`Approved "${target.shortHeading}" — queued safely (nothing auto-sent).`);
      }
      setEngineMode('executing');
      setTimeout(() => setEngineMode('watching'), 1500);
    },
    [approvals, mountModuleCard, pushActivity, pushMessage, session]
  );

  const handleReject = useCallback(
    async (id) => {
      const target = approvals.find((a) => a.id === id);
      if (!target) return;
      if (session && !String(id).startsWith('apr-')) {
        await updateSupabaseApproval(id, 'rejected').catch(() => {});
      }
      setApprovals((prev) => prev.map((a) => (a.id === id ? { ...a, status: 'rejected' } : a)));
      setSelectedApprovalId(null);
      pushActivity(`Rejected — ${target.shortHeading}`, 'muted');
      pushMessage(`Rejected "${target.shortHeading}".`);
    },
    [approvals, pushActivity, pushMessage, session]
  );

  const handleCopyApproval = useCallback(
    async (item) => {
      if (!item) return;
      try {
        await navigator.clipboard.writeText(item.draft);
        pushMessage('Copied draft/code to clipboard.');
      } catch {
        pushMessage('Select text inside preview to copy.');
      }
    },
    [pushMessage]
  );

  const handleToggleAway = useCallback(
    async (forceVal) => {
      const next = typeof forceVal === 'boolean' ? forceVal : !awayMode;
      setAwayMode(next);
      if (next) {
        pushMessage('Seri sir, naan paakuren. Research start...');
        const run = await triggerAutonomousRun();
        setEngineMode('executing');
        pushActivity('Autonomous mode activated (Hard Lock ON)', 'orange');
        const briefing = run?.results?.[0]?.briefing;
        pushMessage(briefing ? `Sir, briefing: ${briefing}` : 'Sir, autonomous run mudiyala. Brain limit irukalam, apram try panren.');
        if (session) await syncFromSupabase(session);
      } else {
        setEngineMode('watching');
        pushActivity('Switched to standby mode', 'green');
        pushMessage('Standing by across all projects.');
      }
    },
    [awayMode, pushActivity, pushMessage, session, syncFromSupabase]
  );

  const handleAddTask = useCallback(
    async (title) => {
      const tempId = `tsk-${Date.now()}`;
      setTasks((prev) => [
        { id: tempId, title, due: 'Today', tagType: 'orange', project: session ? 'P003' : 'All Projects', done: false },
        ...prev,
      ]);
      if (session && projectId) {
        const created = await createSupabaseTask(title, projectId).catch(() => null);
        if (created?.id) {
          setTasks((prev) => prev.map((t) => (t.id === tempId ? { ...t, id: created.id } : t)));
        }
      }
      pushActivity(`Task added — ${title}`, 'blue');
    },
    [projectId, pushActivity, session]
  );

  const handleAddLead = useCallback(
    async (name) => {
      const initials = name.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
      const tempId = `ld-${Date.now()}`;
      setLeads((prev) => [
        { id: tempId, initials: initials || 'L', name, meta: session ? 'Supabase P003' : 'Added via ULTRON', score: 78, status: 'orange' },
        ...prev,
      ]);
      if (session && projectId) {
        const created = await createSupabaseLead(name, projectId).catch(() => null);
        if (created?.id) {
          setLeads((prev) => prev.map((l) => (l.id === tempId ? { ...l, id: created.id } : l)));
        }
      }
      pushActivity(`Lead saved — ${name}`, 'green');
    },
    [projectId, pushActivity, session]
  );

  const pendingApprovals = useMemo(() => approvals.filter((a) => a.status === 'pending'), [approvals]);
  const openTasksCount = useMemo(() => tasks.filter((t) => !t.done).length, [tasks]);

  const executeCommand = useCallback(
    async (rawText) => {
      const clean = rawText.trim();
      if (!clean) return;
      setInput('');

      setMessages((prev) => [
        ...prev.slice(-499),
        { id: `u-${Date.now()}`, ts: new Date().toISOString(), role: 'user', time: getTimeIST(), text: clean },
      ]);

      const tickM=clean.toLowerCase().match(/\b(un)?tick\b.*?(first|second|third|fourth|\d+)?/);
      if(tickM && clean.toLowerCase().includes('task')){
        const words={first:0,second:1,third:2,fourth:3};const n=/\b(\d+)\b/.test(clean)?parseInt(clean.match(/\b(\d+)\b/)[1]):1;
        const start=words[tickM[2]]??0;const done=!tickM[1];
        const targets=tasks.slice(start,start+n);
        setTasks(prev=>prev.map(t=>targets.some(x=>x.id===t.id)?{...t,done}:t));
        targets.forEach(t=>updateSupabaseTaskDone(t.id,done).catch(()=>{}));
        updateCard('tasks',{isOpen:true,isMinimized:false});
        pushMessage(done?`Ticked ${targets.length} task.`:`Unticked ${targets.length} task.`);
        return;
      }
      const result = parseUltronCommand(clean, {
        cards,
        learnedModules,
        pendingApprovals,
        overlayOpen,
        selectedApprovalId,
        awayMode,
      });

      const { action, reply, link, engineMode: nextMode } = result;
      if (nextMode) {
        setEngineMode(nextMode);
        setTimeout(() => setEngineMode(awayMode ? 'executing' : 'thinking'), 2200);
      }

      if (action.type !== 'NONE') {
        switch (action.type) {
          case 'SELECT_PART':
            setSelectedPartId(action.partId);
            pushActivity(`Inspected 3D part — ${action.partId}`, 'orange');
            pushMessage(reply);
            break;
          case 'RESET_3D':
            setSelectedPartId(null);
            setResetOrbitSignal((n) => n + 1);
            pushMessage(reply);
            break;
          case 'OPEN_OVERLAY':
            setOverlayOpen(true);
            setSelectedApprovalId(null);
            setDrawerOpen(false);
            pushMessage(reply);
            break;
          case 'CLOSE_OVERLAY':
            setSelectedApprovalId(null);
            setOverlayOpen(false);
            pushMessage(reply);
            break;
          case 'CLOSE_TOP_OR_OVERLAY':
            if (selectedApprovalId) setSelectedApprovalId(null);
            else if (overlayOpen) setOverlayOpen(false);
            else if (drawerOpen) setDrawerOpen(false);
            pushMessage(reply);
            break;
          case 'SELECT_APPROVAL_INDEX': {
            const item = pendingApprovals[action.index];
            if (item) {
              setOverlayOpen(true);
              setSelectedApprovalId(item.id);
            }
            pushMessage(reply);
            break;
          }
          case 'DECIDE_APPROVAL': {
            const item =
              action.index >= 0
                ? pendingApprovals[action.index]
                : approvals.find((a) => a.id === selectedApprovalId) || pendingApprovals[0];
            if (item) {
              if (action.decision === 'approved') await handleApprove(item.id);
              else await handleReject(item.id);
            }
            break;
          }
          case 'COPY_APPROVAL': {
            const item = approvals.find((a) => a.id === selectedApprovalId) || pendingApprovals[0];
            await handleCopyApproval(item);
            break;
          }
          case 'PROPOSE_NEW_MODULE':
            await proposeNewModule(action.request, action.coords, action.size, action.placementDesc);
            break;
          case 'PROPOSE_MODULE_EDIT': {
            const mod = learnedModules.find((m) => m.id === action.moduleId);
            if (mod) {
              const { updatedModule, summary } = applyNaturalEditToModule(mod, action.instruction);
              proposeModuleEdit(mod, updatedModule.code, summary);
            }
            break;
          }
          case 'OPEN_LEARNED_MODULE': {
            const mod = learnedModules.find((m) => m.id === action.moduleId);
            if (mod) mountModuleCard(mod, action.coords, action.size);
            pushMessage(reply);
            break;
          }
          case 'OPEN_YOUTUBE_CARD': {
            const q = action.query || 'Tom and Jerry';
            setCards((prev) => [...prev.filter((c) => c.id !== 'youtube'), { id: 'youtube', type: 'youtube', title: `YouTube — ${q}`, query: q, isOpen: true, isMinimized: false, x: 37.5, y: 14, w: 30, h: 40, z: 60 }]);
            pushMessage(reply);
            break;
          }
          case 'OPEN_CHART_CARD': {
            setCards((prev) => [...prev.filter((c) => c.id !== 'chart'), { id: 'chart', type: 'chart', title: 'Ultron Chart', isOpen: true, isMinimized: false, x: 37.5, y: 14, w: 28, h: 36, z: 61 }]);
            pushMessage(reply);
            break;
          }
          case 'OPEN_PC_CARD': {
            setCards((prev) => [...prev.filter((c) => c.id !== 'pc'), { id: 'pc', type: 'pc', title: 'Ultron PC Live', isOpen: true, isMinimized: false, x: 30, y: 10, w: 40, h: 48, z: 62 }]);
            pushMessage(reply);
            break;
          }
          case 'UPDATE_CARD':
            zCounterRef.current += 1;
            updateCard(action.cardId, { ...action.patch, z: zCounterRef.current });
            flashHighlight(action.cardId);
            pushMessage(reply);
            break;
          case 'CLOSE_CARD':
            closeCard(action.cardId);
            pushMessage(reply);
            break;
          case 'RESET_LAYOUT':
            setCards(DEFAULT_CARD_LAYOUTS);
            setSelectedPartId(null);
            setResetOrbitSignal((n) => n + 1);
            pushMessage(reply);
            break;
          case 'CLEAR_CARDS':
            setCards((prev) => prev.map((c) => ({ ...c, isOpen: false })));
            pushMessage(reply);
            break;
          case 'TOGGLE_AWAY':
            await handleToggleAway(action.value);
            break;
          case 'ADD_TASK':
            handleAddTask(action.title);
            updateCard('tasks', { isOpen: true, isMinimized: false });
            flashHighlight('tasks');
            pushMessage(reply);
            break;
          case 'ADD_LEAD':
            handleAddLead(action.name);
            updateCard('leads', { isOpen: true, isMinimized: false });
            flashHighlight('leads');
            pushMessage(reply);
            break;
          case 'CREATE_DRAFT_APPROVAL': {
            const newApr = {
              id: `apr-${Date.now()}`,
              title: `Draft — ${action.topic}`,
              shortHeading: `Draft — ${action.topic}`,
              subtitle: 'Queued by ULTRON • Needs OK',
              type: 'post',
              channel: 'Draft Only (External Locked)',
              risk: 'Medium • Approval Required',
              project: 'ProjectX',
              createdAt: getTimeIST(),
              status: 'pending',
              draft: `Draft created for: ${action.topic}\n\nNote: Zero auto-send enabled.`,
            };
            setApprovals((prev) => [newApr, ...prev]);
            pushActivity(`Draft queued — ${action.topic}`, 'orange');
            pushMessage(reply, { reviewApprovalId: newApr.id });
            break;
          }
          default:
            pushMessage(reply, link ? { link } : undefined);
            break;
        }
        return;
      }

      // Conversational message (action === 'NONE'):
      // If link launcher (like YouTube), show immediately!
      if (link) {
        pushMessage(reply, { link });
        return;
      }

      // Call REAL Phase 9 AI Brain backend (Groq openai/gpt-oss-120b -> Gemini fallback)!
      if (session) {
        setIsThinking(true);
        const live = await sendChatMessage(clean+'\n[SCREEN tasks='+tasks.map((t,i)=>(i+1)+'.'+t.title+' '+(t.done?'done':'todo')).join('; ')+' approvals='+approvals.length+']', { projectId, conversationId });
        setIsThinking(false);
        if (live?.ok && live.reply) {
          pushMessage(live.reply);
          return;
        }
        if (live?.reason === 'auth-expired') {
          setAiState('needs-auth');
          pushMessage('Session expired — sign in again (top-right) to resume live AI.');
          return;
        }
        if (live?.reason === 'missing-ids') {
          pushMessage('Signed in, but P003 project/conversation is still syncing (or blocked by RLS). Try again in a moment.');
          return;
        }
        if (live?.reason) {
          pushMessage(`Live AI returned an error (${live.reason}). Backend check panren, marupadi try pannunga sir.`);
          return;
        }
      }

      // Clean honest local fallback
      pushMessage(reply);
    },
    [
      aiState,
      approvals,
      awayMode,
      cards,
      closeCard,
      conversationId,
      drawerOpen,
      flashHighlight,
      handleAddLead,
      handleAddTask,
      handleApprove,
      handleCopyApproval,
      handleReject,
      handleToggleAway,
      learnedModules,
      mountModuleCard,
      overlayOpen,
      pendingApprovals,
      projectId,
      proposeModuleEdit,
      proposeNewModule,
      pushActivity,
      pushMessage,
      selectedApprovalId,
      session,
      updateCard,
    ]
  );

  const toggleMic = useCallback(() => {
    if (!speechSupported) {
      pushMessage('Mic speech recognition unsupported — typing dock use pannu Manova.');
      return;
    }
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }
    try {
      const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
      const rec = new SpeechRec();
      rec.lang = 'en-IN';
      rec.continuous = false;
      rec.interimResults = true;
      rec.onstart = () => {
        setListening(true);
        setEngineMode('listening');
      };
      rec.onresult = (event) => {
        let transcript = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          transcript += event.results[i][0].transcript;
        }
        setInput(transcript);
        if (event.results[event.results.length - 1].isFinal) executeCommand(transcript);
      };
      rec.onerror = () => {
        setListening(false);
        setEngineMode('watching');
        pushMessage('Voice pickup miss aachu — retry mic or type pannu.');
      };
      rec.onend = () => setListening(false);
      recognitionRef.current = rec;
      rec.start();
    } catch {
      setListening(false);
      pushMessage('Mic permission needed — browser settings check pannu.');
    }
  }, [executeCommand, listening, pushMessage, speechSupported]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (selectedApprovalId) setSelectedApprovalId(null);
        else if (overlayOpen) setOverlayOpen(false);
        else if (drawerOpen) setDrawerOpen(false);
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen, overlayOpen, selectedApprovalId]);

  const renderCard = (card) => {
    let badge = null;
    let liveDot = false;
    let actionLabel = null;
    let onAction = null;
    let body = null;

    if (card.type === 'module') {
      const mod = learnedModules.find((m) => m.id === card.moduleId);
      if (!mod) return null;
      badge = `v${mod.version || 1}`;
      liveDot = true;
      body = (
        <ModuleSandbox
          mod={mod}
          onProposeCodeEdit={(targetMod, nextCode, summary) => proposeModuleEdit(targetMod, nextCode, summary)}
          onRollback={rollbackModule}
          onForget={forgetModule}
        />
      );
    } else {
      switch (card.type) {
        case 'approvals':
          badge = pendingApprovals.length;
          actionLabel = 'View all';
          onAction = () => {
            setOverlayOpen(true);
            setSelectedApprovalId(null);
          };
          body = (
            <ApprovalsCardBody
              approvals={approvals}
              onSelectApproval={(id) => {
                setOverlayOpen(true);
                setSelectedApprovalId(id);
              }}
            />
          );
          break;
        case 'tasks':
          badge = openTasksCount;
          body = (
            <TasksCardBody
              tasks={tasks}
              onToggleTask={(id) => {
                setTasks((p) =>
                  p.map((t) => {
                    if (t.id !== id) return t;
                    const nextDone = !t.done;
                    if (session && !String(id).startsWith('tsk-')) {
                      updateSupabaseTaskDone(id, nextDone).catch(() => {});
                    }
                    return { ...t, done: nextDone };
                  })
                );
              }}
              onAddTask={handleAddTask}
            />
          );
          break;
        case 'learned':
          badge = learnedModules.length;
          body = (
            <LearnedModulesCardBody
              modules={learnedModules}
              onOpenModule={(id) => {
                const mod = learnedModules.find((m) => m.id === id);
                if (mod) mountModuleCard(mod, POSITION_SLOTS['bottom left']);
              }}
              onForgetModule={forgetModule}
              onTeachNew={(req) => proposeNewModule(req, POSITION_SLOTS['bottom left'], { w: 22.8, h: 37 }, 'left')}
            />
          );
          break;
        case 'leads':
          badge = leads.length;
          body = <LeadsCardBody leads={leads} onAddLead={handleAddLead} />;
          break;
        case 'projects':
          body = <ProjectsCardBody projects={projects} />;
          break;
        case 'workers':
          badge = `${workers.filter((w) => w.status !== 'Idle').length} Live`;
          body = (
            <WorkersCardBody
              workers={workers}
              onToggleWorker={(id) =>
                setWorkers((p) =>
                  p.map((w) =>
                    w.id !== id
                      ? w
                      : {
                          ...w,
                          status: w.status === 'Active' ? 'Working' : w.status === 'Working' ? 'Idle' : 'Active',
                          tone: w.status === 'Active' ? 'orange' : w.status === 'Working' ? 'muted' : 'green',
                        }
                  )
                )
              }
            />
          );
          break;
        case 'activity':
          liveDot = true;
          body = <ActivityCardBody activity={activity} />;
          break;
        case 'briefing':
          body = (
            <BriefingCardBody
              briefing={briefing}
              onOpenTomorrow={() => proposeNewModule('focus timer', POSITION_SLOTS['top right'], { w: 22.8, h: 34 }, 'right')}
            />
          );
          break;
        case 'chat':
          liveDot = true;
          body = <ChatCardBody messages={messages} />;
          break;
        case 'pc':
          body = <div style={{padding:12}}>PC live view removed sir. Bandwidth save.</div>;
          break;
        case 'youtube':
          body = (
            <div>
              <iframe title="YouTube" style={{ width: '100%', height: 220, border: 0, borderRadius: 12 }} allow="autoplay; encrypted-media" allowFullScreen src={`https://www.youtube-nocookie.com/embed?listType=search&list=${encodeURIComponent(card.query || 'Tom and Jerry')}`} />
              <a href={`https://www.youtube.com/results?search_query=${encodeURIComponent(card.query || '')}`} target="_blank" rel="noreferrer">Open in YouTube</a>
            </div>
          );
          break;
        case 'chart': {
          const rows = [['Open tasks', tasks.filter((t) => !t.done).length], ['Leads', leads.length], ['Approvals', approvals.filter((a) => a.status === 'pending').length], ['Projects', projects.length]];
          const max = Math.max(1, ...rows.map((r) => r[1]));
          body = (<div>{rows.map(([label, v]) => (<div key={label} style={{ margin: '10px 0' }}><div>{label}: {v}</div><div style={{ height: 14, borderRadius: 7, background: '#10B981', width: `${Math.max(6, (v / max) * 100)}%` }} /></div>))}</div>);
          break;
        }
        default:
          body = <CustomCardBody card={card} />;
          break;
      }
    }

    return (
      <FloatingCard
        key={card.id}
        card={card}
        badge={badge}
        liveDot={liveDot}
        actionLabel={actionLabel}
        onAction={onAction}
        onFocus={focusCard}
        onUpdate={updateCard}
        onClose={closeCard}
        isHighlighted={highlightedCardId === card.id}
        isMobile={isMobile}
      >
        {body}
      </FloatingCard>
    );
  };

  const openCards = cards.filter((c) => c.isOpen);
  const rpmTarget = awayMode ? 6200 : engineMode === 'executing' ? 5600 : engineMode === 'thinking' ? 4800 : engineMode === 'listening' ? 3800 : 2800;
  const dockStatus = listening
    ? 'ULTRON is listening'
    : isThinking
      ? 'Calling live AI'
      : awayMode
        ? 'Autonomous active'
        : '3D Core live';

  return (
    <div className="ultron-shell">
      <TopBar
        pendingCount={pendingApprovals.length}
        awayMode={awayMode}
        drawerOpen={drawerOpen}
        onToggleDrawer={() => setDrawerOpen((v) => !v)}
        onOpenApprovals={() => {
          setOverlayOpen(true);
          setSelectedApprovalId(null);
        }}
        onToggleAway={() => handleToggleAway()}
        userEmail={session?.user?.email || null}
        onOpenAuth={() => setAiSetupOpen(true)}
      />

      {/* Exact Approved Engine Cutaway + 60fps Mechanical Layer + 8 Touchable Anatomy Pins */}
      <EngineCore
        mode={engineMode}
        awayMode={awayMode}
        rpmTarget={rpmTarget}
        selectedPartId={selectedPartId}
        onSelectPart={(partId) => setSelectedPartId(partId)}
        hasOpenCards={openCards.length > 0}
        isMobile={isMobile}
        resetOrbitSignal={resetOrbitSignal}
      />

      {viewMode === '3d' ? null : <main className="workspace-layer desktop-cards-layer" aria-label="ULTRON Floating Workspace">
        {openCards.map(renderCard)}
      </main>}

      {viewMode !== '3d' && openCards.length > 0 && (
        <main className="mobile-feed-layer" aria-label="ULTRON Mobile Workspace">
          {openCards.map(renderCard)}
        </main>
      )}

      {drawerOpen && (
        <CardsDrawer
          cards={cards}
          onToggleCard={(cardId) => {
            setCards((prev) =>
              prev.map((c) => (c.id === cardId ? { ...c, isOpen: !c.isOpen, isMinimized: false } : c))
            );
          }}
          onQuickCreate={(name) => {
            proposeNewModule(name, POSITION_SLOTS['top right'], { w: 22.8, h: 36 }, 'right');
            setDrawerOpen(false);
          }}
          onFocusEngine={() => {
            setCards((prev) => prev.map((c) => ({ ...c, isOpen: false })));
            setDrawerOpen(false);
            pushMessage('Clean 3D WebGL engine core back.');
          }}
          onResetLayout={() => {
            setCards(DEFAULT_CARD_LAYOUTS);
            setSelectedPartId(null);
            setResetOrbitSignal((n) => n + 1);
            setDrawerOpen(false);
            pushMessage('Fresh clean 3D screen reset.');
          }}
          onClose={() => setDrawerOpen(false)}
        />
      )}

      {overlayOpen && (
        <ApprovalsOverlay
          approvals={approvals}
          selectedId={selectedApprovalId}
          onSelect={(id) => setSelectedApprovalId(id)}
          onBack={() => setSelectedApprovalId(null)}
          onClose={() => {
            setSelectedApprovalId(null);
            setOverlayOpen(false);
          }}
          onApprove={handleApprove}
          onReject={handleReject}
          onCopy={handleCopyApproval}
        />
      )}

      {(aiSetupOpen || (authChecked && !session)) && (
        <AuthGate
          session={session}
          aiState={aiState}
          onSignedIn={async (newSession) => {
            setSession(newSession);
            setAiSetupOpen(false);
            await syncFromSupabase(newSession);
            pushMessage(`Connected as ${newSession.user?.email}. Session stays signed in automatically.`);
          }}
          onSignedOut={() => {
            setSession(null);
            setProjectId(null);
            setConversationId(null);
            setAiState('needs-auth');
            setAiSetupOpen(false);
            pushMessage('Signed out cleanly. Local mode active.');
          }}
          onClose={() => { if (session) setAiSetupOpen(false); }}
        />
      )}


      {viewMode === '3d' ? null : <button onClick={() => setChatLogOpen(true)} style={{ display: 'none', position: 'fixed', top: 64, right: 16, zIndex: 60, background: '#10B981', color: '#111', border: 0, borderRadius: 999, padding: '8px 14px', fontWeight: 700, cursor: 'pointer' }}>Full Chat Log</button>}
      {chatLogOpen && (
        <div style={{ position: 'fixed', left: 0, right: 0, bottom: 0, top: 0, zIndex: 210, background: '#0a0a0a', color: '#fff', overflowY: 'auto', padding: '20px 16px 90px', borderTop: '2px solid #10B981' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', maxWidth: 900, margin: '0 auto 16px', position: 'sticky', top: 0, background: '#0a0a0a', padding: '10px 0', zIndex: 5, flexWrap: 'wrap', gap: 10 }}>
            <h2 style={{ margin: 0 }}>ULTRON Full Chat Log</h2>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button onClick={() => { const txt = messages.map((m) => `${m.role === 'user' ? 'Manova' : 'ULTRON'} [${m.time || ''}] ${m.text}`).join('\n'); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/plain' })); a.download = 'ultron-chat-log.txt'; a.click(); }} style={{ background: '#374151', color: '#fff', border: 0, borderRadius: 999, padding: '8px 14px', fontWeight: 700, cursor: 'pointer' }}>Download Log</button>
              <button onClick={() => setChatLogOpen(false)} style={{ background: '#10B981', color: '#111', border: 0, borderRadius: 999, padding: '8px 16px', fontWeight: 700, cursor: 'pointer' }}>Back</button>
            </div>
          </div>
          <div style={{ maxWidth: 900, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 10 }}>
            {messages.map((m) => (
              <div key={m.id} style={{ alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start', maxWidth: '85%', background: m.role === 'user' ? '#7c2d12' : '#1f2937', borderRadius: 16, padding: '10px 14px' }}>
                <div style={{ fontSize: 12, opacity: 0.75, marginBottom: 4 }}>{m.role === 'user' ? 'Manova' : 'ULTRON'} · {m.time || ''}</div>
                <div style={{ whiteSpace: 'pre-wrap', lineHeight: 1.5 }}>{String(m.text).split(/\*\*(.+?)\*\*/g).map((part,i)=>i%2?<strong key={i}>{part}</strong>:part)}</div>
              </div>
            ))}
            {messages.length === 0 && <div>No chat yet sir.</div>}
          </div>
        </div>
      )}


      {viewMode === 'workspace' && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 200, background: '#09090B', color: '#fff', display: 'flex', flexDirection: 'column', overflowX: 'hidden', maxWidth: '100vw', boxSizing: 'border-box', fontFamily: 'system-ui, sans-serif' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: isMobile ? '8px 10px' : '12px 16px', borderBottom: '1px solid #26262b', flexWrap: 'wrap', gap: 10 }}>
            <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
              <b style={{ fontSize: isMobile ? 15 : 18, whiteSpace: 'nowrap' }}>ULTRON <span style={{ color: '#10B981' }}>PROJECTX</span></b>
              <button onClick={() => setViewMode('workspace')} style={{ background: '#10B981', color: '#111', border: 0, borderRadius: 999, padding: '6px 14px', fontWeight: 700, cursor: 'pointer' }}>Workspace</button>
              <button onClick={() => setViewMode('3d')} style={{ background: '#26262b', color: '#fff', border: 0, borderRadius: 999, padding: '6px 14px', fontWeight: 700, cursor: 'pointer' }}>3D Core</button>
            </div>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              {!isMobile && <><span>Approvals {pendingApprovals.length}</span><span>Tasks {openTasksCount}</span><span>{session?.user?.email?.startsWith('santhiya') ? 'Partner' : 'Manova'} CONNECTED</span></>}
              <button onClick={() => setChatLogOpen(true)} style={{ background: '#10B981', color: '#111', border: 0, borderRadius: 999, padding: '6px 14px', fontWeight: 700, cursor: 'pointer' }}>Full Chat Log</button>
            </div>
          </div>
          <div style={{ flex: 1, display: 'flex', minHeight: 0 }}>
            <div style={{ flex: isMobile ? '1 1 100%' : '0 0 68%', display: 'flex', flexDirection: 'column', minWidth: 0 }}>
              <div ref={chatScrollRef} style={{ flex: 1, overflowY: 'auto', overflowX: 'hidden', wordBreak: 'break-word', padding: isMobile ? '14px 16px' : '20px 28px', fontSize: isMobile ? 15 : 16, lineHeight: 1.65 }}>
                {messages.slice(-100).map((m) => (
                  <div key={m.id} style={{ marginBottom: 22 }}>
                    <div style={{ fontSize: 12, fontWeight: 800, letterSpacing: 1, color: m.role === 'user' ? '#fff' : '#10B981' }}>{m.role === 'user' ? (session?.user?.email?.startsWith('santhiya') ? 'PARTNER' : 'MANO') : 'ULTRON'} <span style={{ opacity: .5, fontWeight: 400 }}>{m.time || ''}</span></div>
                    <div style={{ whiteSpace: 'pre-wrap' }}>{String(m.text).split('[SCREEN')[0].split(/\*\*(.+?)\*\*/g).map((part,i)=>i%2?<strong key={i}>{part}</strong>:part)}</div>
                  </div>
                ))}
              </div>
              <div style={{ padding: '10px 16px', borderTop: '1px solid #26262b' }}>
                <div style={{ display: 'flex', gap: 8, marginBottom: 10, flexWrap: 'wrap' }}>
                  {(isMobile ? [`Approvals ${pendingApprovals.length}`,`Tasks ${openTasksCount}`,`Learned ${learnedModules.length}`,'I am leaving'] : ['Draft for Approval','Task List','Tell Partner','I am leaving']).map((q) => (
                    <button key={q} onClick={() => q === 'I am leaving' ? handleToggleAway() : setInput(q === 'Tell Partner' ? 'tell partner ' : q.toLowerCase() + ' ')} style={{ background: '#1c1c20', color: '#fff', border: '1px solid #333', borderRadius: 999, padding: '6px 12px', cursor: 'pointer' }}>{q}</button>
                  ))}
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && input.trim()) { submitOnce(input); setInput(''); } }} placeholder='Ask ULTRON anything... (e.g. "tell partner...")' style={{ flex: 1, background: '#1c1c20', color: '#fff', border: '1px solid #333', borderRadius: 14, padding: '14px 16px', fontSize: 16 }} />
                  <button onClick={toggleMic} style={{ background: '#26262b', color: '#fff', border: 0, borderRadius: 14, padding: '0 16px', cursor: 'pointer' }}>Mic</button>
                  <button onClick={() => { if (input.trim()) { submitOnce(input); setInput(''); } }} style={{ background: '#10B981', color: '#111', border: 0, borderRadius: 14, padding: '0 22px', fontWeight: 800, cursor: 'pointer' }}>Send</button>
                </div>
              </div>
            </div>
            <div style={{ display: isMobile ? 'none' : 'block', flex: '0 0 32%', borderLeft: '1px solid #26262b', overflowY: 'auto', padding: 16 }}>
              <div style={{ background: '#151518', border: '1px solid #26262b', borderRadius: 16, padding: 16, marginBottom: 16 }}>
                <b>3D Core Monitor // P03</b>
                <p style={{ opacity: .7 }}>Engine core active. No Live View.</p>
                <button onClick={() => setViewMode('3d')} style={{ background: '#26262b', color: '#fff', border: 0, borderRadius: 999, padding: '6px 14px', cursor: 'pointer' }}>Expand 3D View</button>
              </div>
              <h3>APPROVALS QUEUE ({pendingApprovals.length})</h3>
              {pendingApprovals.slice(0, 8).map((a) => (
                <button key={a.id} onClick={() => { setOverlayOpen(true); setSelectedApprovalId(a.id); }} style={{ display: 'block', width: '100%', textAlign: 'left', background: '#151518', color: '#fff', border: '1px solid #26262b', borderRadius: 12, padding: 12, marginBottom: 8, cursor: 'pointer' }}>{a.title || a.kind || 'Approval'} <span style={{ color: '#10B981' }}>Pending</span></button>
              ))}
              <h3>Tasks &amp; Leads ({openTasksCount})</h3>
              {tasks.slice(0, 12).map((t) => (
                <label key={t.id} style={{ display: 'block', padding: '8px 0', borderBottom: '1px solid #1f1f23' }}>
                  <input type="checkbox" checked={!!t.done} onChange={() => setTasks((prev) => prev.map((x) => x.id === t.id ? { ...x, done: !x.done } : x))} /> {t.title}
                </label>
              ))}
              <div style={{ marginTop: 18, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button onClick={() => handleToggleAway()} style={{ background: '#26262b', color: '#fff', border: 0, borderRadius: 999, padding: '8px 14px', cursor: 'pointer' }}>I am leaving (Auto Mode)</button>
                <span>Learned: {learnedModules.length}</span><span>No Live View</span>
              </div>
            </div>
          </div>
        </div>
      )}
      {viewMode === '3d' && (
        <button onClick={() => setViewMode('workspace')} style={{ position: 'fixed', top: 64, left: 16, zIndex: 66, background: '#10B981', color: '#111', border: 0, borderRadius: 999, padding: '8px 16px', fontWeight: 800, cursor: 'pointer' }}>Workspace</button>
      )}

      {false && (<BottomDock
        input={input}
        onInputChange={setInput}
        onSubmit={executeCommand}
        listening={listening}
        speechSupported={speechSupported}
        onToggleMic={toggleMic}
        voiceReplyEnabled={voiceReplyEnabled}
        onToggleVoiceReply={() => setVoiceReplyEnabled((v) => !v)}
        pendingCount={pendingApprovals.length}
        taskCount={openTasksCount}
        learnedCount={learnedModules.length}
        awayMode={awayMode}
        statusText={dockStatus}
        onQuickApprovals={() => {
          setOverlayOpen(true);
          setSelectedApprovalId(null);
        }}
        onQuickTasks={() => {
          updateCard('tasks', { isOpen: true, isMinimized: false, x: 1.5, y: 10 });
          focusCard('tasks');
          flashHighlight('tasks');
        }}
        onQuickLearned={() => {
          updateCard('learned', { isOpen: true, isMinimized: false });
          focusCard('learned');
          flashHighlight('learned');
        }}
        onToggleAway={() => handleToggleAway()}
        onQuickSpawn={() => setDrawerOpen((v) => !v)}
        inputRef={inputRef}
        chatFeedSlot={
          <div>
            <div style={chatSize === 'full' ? { position: 'fixed', inset: 0, zIndex: 70, background: '#0a0a0a', overflowY: 'auto', padding: '56px 16px 120px', fontSize: 17, lineHeight: 1.6 } : { height: chatSize === 'half' ? '35vh' : '16vh', overflowY: 'auto' }}>
          <ChatFeed
            messages={messages}
            expanded={chatExpanded}
            onToggleExpand={() => setChatExpanded((v) => !v)}
            onClear={() =>
              setMessages([
                { id: `clr-${Date.now()}`, role: 'ultron', time: getTimeIST(), text: 'Chat cleared. Ready Manova.' },
              ])
            }
            aiState={aiState}
            isThinking={isThinking}
            onReviewPending={(aprId) => {
              setOverlayOpen(true);
              setSelectedApprovalId(aprId);
            }}
            onOpenAiSetup={() => setAiSetupOpen(true)}
          />
            </div>
          </div>
        }
      />)}
    </div>
  );
}
