import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import EngineCore from './components/EngineCore';
import TopBar from './components/TopBar';
import FloatingCard from './components/FloatingCard';
import CardsDrawer from './components/CardsDrawer';
import ApprovalsOverlay from './components/ApprovalsOverlay';
import BottomDock from './components/BottomDock';
import ModuleSandbox from './components/ModuleSandbox';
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
  INITIAL_MESSAGES,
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
  generateModuleWithAI,
  recordApprovalDecision,
  sendChatMessage,
  triggerAutonomousRun,
} from './lib/api';

const STORAGE_KEY = 'ultron_projectx_layout_v4';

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

export default function App() {
  // Zero default cards open on launch — pure 3D interactive ULTRON engine greets Manova!
  const [cards, setCards] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_CARD_LAYOUTS;
  });

  // Permanent Self-Learned Module Library (persisted in localStorage; ready for Supabase `modules` table!)
  const [learnedModules, setLearnedModules] = useState(() => {
    try {
      const saved = localStorage.getItem(MODULES_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return [];
  });

  const [approvals, setApprovals] = useState(INITIAL_APPROVALS);
  const [tasks, setTasks] = useState(INITIAL_TASKS);
  const [leads, setLeads] = useState(INITIAL_LEADS);
  const [projects] = useState(INITIAL_PROJECTS);
  const [workers, setWorkers] = useState(INITIAL_WORKERS);
  const [activity, setActivity] = useState(INITIAL_ACTIVITY);
  const [messages, setMessages] = useState(INITIAL_MESSAGES);

  const [awayMode, setAwayMode] = useState(false);
  const [engineMode, setEngineMode] = useState('thinking');
  const [selectedPartId, setSelectedPartId] = useState(null);
  const [resetOrbitSignal, setResetOrbitSignal] = useState(0);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [overlayOpen, setOverlayOpen] = useState(false);
  const [selectedApprovalId, setSelectedApprovalId] = useState(null);
  const [highlightedCardId, setHighlightedCardId] = useState(null);
  const [pendingReviewId, setPendingReviewId] = useState(null);

  const [input, setInput] = useState('');
  const [lastReply, setLastReply] = useState('Vanakkam Manova. Ask for anything — if I don’t have it, I’ll code & learn it.');
  const [listening, setListening] = useState(false);
  const [voiceReplyEnabled, setVoiceReplyEnabled] = useState(false);
  const [isMobile, setIsMobile] = useState(() => window.innerWidth < 960);

  const inputRef = useRef(null);
  const recognitionRef = useRef(null);
  const zCounterRef = useRef(40);
  const replyTimerRef = useRef(null);

  const speechSupported =
    typeof window !== 'undefined' &&
    Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cards));
    } catch {
      // ignore
    }
  }, [cards]);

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

  const showReply = useCallback(
    (text, reviewApprovalId = null) => {
      setLastReply(text);
      setPendingReviewId(reviewApprovalId);
      if (replyTimerRef.current) clearTimeout(replyTimerRef.current);
      replyTimerRef.current = setTimeout(() => {
        setLastReply('');
        setPendingReviewId(null);
      }, reviewApprovalId ? 14000 : 6500);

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
          {
            id: mod.id,
            type: 'module',
            moduleId: mod.id,
            title: mod.name,
            isOpen: true,
            isMinimized: false,
            x,
            y,
            w,
            h,
            z: nextZ,
          },
        ];
      });
      flashHighlight(mod.id);
    },
    [flashHighlight]
  );

  // Queue a self-coded NEW module into Pending Approvals before installing!
  const proposeNewModule = useCallback(
    async (requestText, coords = POSITION_SLOTS['top right'], size = { w: 22.8, h: 37 }, placementDesc = 'right') => {
      // INTEGRATION: When VITE_MODE=live, ask real FastAPI Groq/Gemini backend first!
      let mod = null;
      try {
        const aiRes = await generateModuleWithAI(requestText);
        if (aiRes && typeof aiRes.code === 'string' && aiRes.code.includes('<html')) {
          const check = scanModuleSafety(aiRes.code);
          if (check.safe) {
            mod = {
              id: `mod-ai-${Date.now()}`,
              slug: `ai-${Date.now()}`,
              name: aiRes.name || 'AI Built Widget',
              description: aiRes.description || requestText,
              keywords: requestText.toLowerCase().split(/\s+/).filter((w) => w.length > 2),
              externalHosts: aiRes.externalHosts || [],
              source: 'ai-generated',
              version: 1,
              code: aiRes.code,
              history: [],
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            };
          }
        }
      } catch {
        // graceful fallback to local self-coding engine
      }

      if (!mod) mod = synthesizeModule(requestText);

      const safety = scanModuleSafety(mod.code);
      if (!safety.safe) {
        showReply(`Blocked unsafe generated code: ${safety.issues.join(', ')}`);
        return;
      }

      const aprId = `apr-mod-${Date.now()}`;
      const newApr = {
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
      };
      setApprovals((prev) => [newApr, ...prev]);
      pushActivity(`ULTRON coded new module — ${mod.name} (awaiting OK)`, 'orange');
      showReply(`New skill coded: "${mod.name}". Review & Install tap pannu!`, aprId);
    },
    [pushActivity, showReply]
  );

  // Queue an EDIT to an already-learned module (natural language or manual code edit!)
  const proposeModuleEdit = useCallback(
    (mod, nextCode, summary) => {
      const safety = scanModuleSafety(nextCode);
      if (!safety.safe) {
        showReply(`Blocked unsafe edit: ${safety.issues.join(', ')}`);
        return;
      }
      const updated = {
        ...mod,
        code: nextCode,
        version: (mod.version || 1) + 1,
        source: 'self-edited',
        history: [
          { version: mod.version || 1, code: mod.code, savedAt: new Date().toISOString() },
          ...(mod.history || []).slice(0, 5),
        ],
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
      pushActivity(`ULTRON drafted edit — ${mod.name} v${updated.version}`, 'blue');
      showReply(`Update ready for "${mod.name}" (${summary}). Review & Install!`, aprId);
    },
    [pushActivity, showReply]
  );

  const rollbackModule = useCallback(
    (moduleId) => {
      setLearnedModules((prev) =>
        prev.map((m) => {
          if (m.id !== moduleId || !m.history?.length) return m;
          const [last, ...rest] = m.history;
          pushActivity(`Rolled back ${m.name} → v${last.version}`, 'blue');
          showReply(`Rolled back "${m.name}" to v${last.version}.`);
          return { ...m, code: last.code, version: last.version, history: rest, updatedAt: new Date().toISOString() };
        })
      );
    },
    [pushActivity, showReply]
  );

  const forgetModule = useCallback(
    (moduleId) => {
      const target = learnedModules.find((m) => m.id === moduleId);
      setLearnedModules((prev) => prev.filter((m) => m.id !== moduleId));
      setCards((prev) => prev.filter((c) => c.id !== moduleId));
      if (target) {
        pushActivity(`Forgot module — ${target.name}`, 'muted');
        showReply(`Removed "${target.name}" from learned memory.`);
      }
    },
    [learnedModules, pushActivity, showReply]
  );

  // Approvals handlers — handles BOTH external action locks & self-coded module installs!
  const handleApprove = useCallback(
    async (id) => {
      const target = approvals.find((a) => a.id === id);
      if (!target) return;
      await recordApprovalDecision(id, 'approved');
      setApprovals((prev) => prev.map((a) => (a.id === id ? { ...a, status: 'approved' } : a)));
      setSelectedApprovalId(null);
      setPendingReviewId(null);

      if ((target.type === 'module' || target.type === 'module-edit') && target.modulePayload) {
        const mod = target.modulePayload;
        setLearnedModules((prev) => {
          const exists = prev.some((m) => m.id === mod.id);
          return exists ? prev.map((m) => (m.id === mod.id ? mod : m)) : [mod, ...prev];
        });
        setOverlayOpen(false);
        mountModuleCard(mod, target.targetCoords || null, target.targetSize || null);
        pushActivity(`Installed module — ${mod.name} (v${mod.version})`, 'green');
        showReply(`Installed & learned "${mod.name}" v${mod.version}! Live in sandbox now.`);
      } else {
        pushActivity(`Approved (locked queue) — ${target.shortHeading}`, 'green');
        showReply(`Approved! "${target.shortHeading}" queued safely — nothing auto-sent.`);
      }
      setEngineMode('executing');
      setTimeout(() => setEngineMode('watching'), 1600);
    },
    [approvals, mountModuleCard, pushActivity, showReply]
  );

  const handleReject = useCallback(
    async (id) => {
      const target = approvals.find((a) => a.id === id);
      if (!target) return;
      await recordApprovalDecision(id, 'rejected');
      setApprovals((prev) => prev.map((a) => (a.id === id ? { ...a, status: 'rejected' } : a)));
      setSelectedApprovalId(null);
      setPendingReviewId(null);
      pushActivity(`Rejected — ${target.shortHeading}`, 'muted');
      showReply(`Rejected "${target.shortHeading}". Safe ah stop pannitten.`);
    },
    [approvals, pushActivity, showReply]
  );

  const handleCopyApproval = useCallback(
    async (item) => {
      if (!item) return;
      try {
        await navigator.clipboard.writeText(item.draft);
        showReply('Copied to clipboard Manova!');
      } catch {
        showReply('Select text inside preview to copy.');
      }
    },
    [showReply]
  );

  const handleToggleAway = useCallback(
    async (forceVal) => {
      const next = typeof forceVal === 'boolean' ? forceVal : !awayMode;
      setAwayMode(next);
      if (next) {
        await triggerAutonomousRun();
        setEngineMode('executing');
        pushActivity('Autonomous mode activated (Hard Lock ON)', 'orange');
        showReply('Autonomous mode ON Manova! Research & prep run pannuven, send panna un OK venum.');
      } else {
        setEngineMode('watching');
        pushActivity('Switched to standby JARVIS mode', 'green');
        showReply('Standing by Manova! 3D core cruising smooth.');
      }
    },
    [awayMode, pushActivity, showReply]
  );

  const handleAddTask = useCallback(
    (title) => {
      setTasks((prev) => [
        { id: `tsk-${Date.now()}`, title, due: 'Today', tagType: 'orange', project: 'All Projects', done: false },
        ...prev,
      ]);
      pushActivity(`Task added — ${title}`, 'blue');
    },
    [pushActivity]
  );

  const handleAddLead = useCallback(
    (name) => {
      const initials = name
        .split(/\s+/)
        .map((w) => w[0])
        .join('')
        .slice(0, 2)
        .toUpperCase();
      setLeads((prev) => [
        { id: `ld-${Date.now()}`, initials: initials || 'L', name, meta: 'Added via ULTRON • New', score: 78, status: 'orange' },
        ...prev,
      ]);
      pushActivity(`Lead saved — ${name}`, 'green');
    },
    [pushActivity]
  );

  const pendingApprovals = useMemo(() => approvals.filter((a) => a.status === 'pending'), [approvals]);
  const openTasksCount = useMemo(() => tasks.filter((t) => !t.done).length, [tasks]);

  // Unified command executor (typed text OR Web Speech API transcript)
  const executeCommand = useCallback(
    async (rawText) => {
      const clean = rawText.trim();
      if (!clean) return;
      setInput('');

      setMessages((prev) => [
        ...prev.slice(-19),
        { id: `u-${Date.now()}`, role: 'user', time: getTimeIST(), text: clean },
      ]);

      sendChatMessage(clean, { awayMode, pendingCount: pendingApprovals.length }).catch(() => {});

      const result = parseUltronCommand(clean, {
        cards,
        learnedModules,
        pendingApprovals,
        overlayOpen,
        selectedApprovalId,
        awayMode,
      });

      const { action, reply, engineMode: nextMode } = result;
      if (nextMode) {
        setEngineMode(nextMode);
        setTimeout(() => setEngineMode(awayMode ? 'executing' : 'thinking'), 2600);
      }

      switch (action.type) {
        case 'SELECT_PART':
          setSelectedPartId(action.partId);
          pushActivity(`Inspected 3D core — ${action.partId}`, 'orange');
          showReply(reply);
          break;
        case 'RESET_3D':
          setSelectedPartId(null);
          setResetOrbitSignal((n) => n + 1);
          showReply(reply);
          break;
        case 'OPEN_OVERLAY':
          setOverlayOpen(true);
          setSelectedApprovalId(null);
          setDrawerOpen(false);
          showReply(reply);
          break;
        case 'CLOSE_OVERLAY':
          setSelectedApprovalId(null);
          setOverlayOpen(false);
          showReply(reply);
          break;
        case 'CLOSE_TOP_OR_OVERLAY':
          if (selectedApprovalId) setSelectedApprovalId(null);
          else if (overlayOpen) setOverlayOpen(false);
          else if (drawerOpen) setDrawerOpen(false);
          showReply(reply);
          break;
        case 'SELECT_APPROVAL_INDEX': {
          const item = pendingApprovals[action.index];
          if (item) {
            setOverlayOpen(true);
            setSelectedApprovalId(item.id);
          }
          showReply(reply);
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
          showReply(reply);
          break;
        }
        case 'UPDATE_CARD':
          zCounterRef.current += 1;
          updateCard(action.cardId, { ...action.patch, z: zCounterRef.current });
          flashHighlight(action.cardId);
          showReply(reply);
          break;
        case 'CLOSE_CARD':
          closeCard(action.cardId);
          showReply(reply);
          break;
        case 'RESET_LAYOUT':
          setCards(DEFAULT_CARD_LAYOUTS);
          setSelectedPartId(null);
          setResetOrbitSignal((n) => n + 1);
          showReply(reply);
          break;
        case 'CLEAR_CARDS':
          setCards((prev) => prev.map((c) => ({ ...c, isOpen: false })));
          showReply(reply);
          break;
        case 'TOGGLE_AWAY':
          await handleToggleAway(action.value);
          break;
        case 'ADD_TASK':
          handleAddTask(action.title);
          updateCard('tasks', { isOpen: true, isMinimized: false });
          flashHighlight('tasks');
          showReply(reply);
          break;
        case 'ADD_LEAD':
          handleAddLead(action.name);
          updateCard('leads', { isOpen: true, isMinimized: false });
          flashHighlight('leads');
          showReply(reply);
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
          showReply(reply, newApr.id);
          break;
        }
        default:
          showReply(reply);
          break;
      }

      setMessages((prev) => [
        ...prev.slice(-19),
        { id: `a-${Date.now()}`, role: 'ultron', time: getTimeIST(), text: reply },
      ]);
    },
    [
      approvals,
      awayMode,
      cards,
      closeCard,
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
      proposeModuleEdit,
      proposeNewModule,
      pushActivity,
      selectedApprovalId,
      showReply,
      updateCard,
    ]
  );

  // Web Speech API Voice Input
  const toggleMic = useCallback(() => {
    if (!speechSupported) {
      showReply('Mic speech recognition unsupported — typing dock use pannu Manova!');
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
        showReply('Voice pickup miss aachu — retry mic or type pannu.');
      };
      rec.onend = () => setListening(false);
      recognitionRef.current = rec;
      rec.start();
    } catch {
      setListening(false);
      showReply('Mic permission needed — browser settings check pannu.');
    }
  }, [executeCommand, listening, showReply, speechSupported]);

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
              onToggleTask={(id) => setTasks((p) => p.map((t) => (t.id === id ? { ...t, done: !t.done } : t)))}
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
              briefing={INITIAL_BRIEFING}
              onOpenTomorrow={() => proposeNewModule('tomorrow plan tracker', POSITION_SLOTS['top right'], { w: 22.8, h: 34 }, 'right')}
            />
          );
          break;
        case 'chat':
          liveDot = true;
          body = <ChatCardBody messages={messages} />;
          break;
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
    : awayMode
      ? 'Autonomous active'
      : engineMode === 'executing'
        ? 'Building workspace'
        : 'ULTRON is thinking';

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
      />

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

      <main className="workspace-layer desktop-cards-layer" aria-label="ULTRON Floating Workspace">
        {openCards.map(renderCard)}
      </main>

      {openCards.length > 0 && (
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
            showReply('Clean 3D engine core back.');
          }}
          onResetLayout={() => {
            setCards(DEFAULT_CARD_LAYOUTS);
            setSelectedPartId(null);
            setResetOrbitSignal((n) => n + 1);
            setDrawerOpen(false);
            showReply('Fresh clean 3D screen reset pannitten.');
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

      <BottomDock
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
        lastReply={lastReply}
        pendingReviewId={pendingReviewId}
        onReviewPending={(aprId) => {
          setOverlayOpen(true);
          setSelectedApprovalId(aprId);
          setPendingReviewId(null);
        }}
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
      />
    </div>
  );
}
