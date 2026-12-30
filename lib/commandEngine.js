// ============================================================================
// ULTRON by ProjectX — Smart Natural Command Engine (English + Tanglish)
// ----------------------------------------------------------------------------
// Fixed from real user screenshot testing:
//   1. "close chart" / "close trrrading chart" actually closes learned modules!
//      (fuzzy matching over BOTH built-in cards AND learned modules/keywords)
//   2. "Show me live trading chart of vodafone idea" builds a dedicated
//      Vodafone Idea (NSE:IDEA) card — NEVER blindly opens BTCUSDT!
//   3. "open tom and jerrrry in carrds" / "play ..." / "watch ..." opens a
//      clean YouTube search action chip — NEVER repeats boilerplate!
//   4. Natural, varied, short JARVIS replies for everyday chat ("ok",
//      "what are you doing?", "what can you do?") — NO robotic repetition!
// ============================================================================

import { computeRelativePlacement, POSITION_SLOTS, SIZE_PRESETS } from '../data/cardDefaults';
import { ENGINE_PARTS } from '../components/EngineCore';
import { findLearnedModule } from './moduleEngine';

const CARD_ALIASES = [
  { id: 'approvals', words: ['approval', 'approvals', 'approve', 'aproval', 'apprroval', 'approvels'] },
  { id: 'tasks', words: ['task', 'tasks', 'todo', 'to-do', 'taks'] },
  { id: 'learned', words: ['learned', 'modules', 'module', 'skills', 'skill', 'library'] },
  { id: 'leads', words: ['lead', 'leads', 'client', 'clients'] },
  { id: 'briefing', words: ['briefing', 'brief', 'summary', 'morning'] },
  { id: 'projects', words: ['project', 'projects', 'workflow', 'proejcts'] },
  { id: 'workers', words: ['worker', 'workers', 'agent', 'agents', 'team'] },
  { id: 'activity', words: ['activity', 'log', 'logs', 'timeline'] },
  { id: 'chat', words: ['chat', 'messages', 'message', 'msg', 'history', 'conversation'] },
];

const EXTERNAL_SITES = [
  { name: 'YouTube', url: 'https://www.youtube.com', words: ['youtube', 'utube', 'yt'] },
  { name: 'Google', url: 'https://www.google.com', words: ['google', 'chrome'] },
  { name: 'GitHub', url: 'https://github.com/manor55/ultron-projectx', words: ['github', 'git', 'repo'] },
  { name: 'Gmail', url: 'https://mail.google.com', words: ['gmail'] },
  { name: 'LinkedIn', url: 'https://www.linkedin.com', words: ['linkedin'] },
  { name: 'X / Twitter', url: 'https://x.com', words: ['twitter'] },
  { name: 'WhatsApp Web', url: 'https://web.whatsapp.com', words: ['whatsapp'] },
  { name: 'Cloudflare Pages', url: 'https://jarvis-p003.pages.dev', words: ['cloudflare', 'workflow'] },
];

const STOCK_RE = /\b(vodafone|idea|tcs|reliance|infosys|infy|tata\s*motors?|hdfc|zomato|nifty|sensex|tesla|tsla|apple|aapl|nvidia|nvda|share)\b/i;

const KNOWN_WIDGET_RE =
  /\b(cricket|ipl|t20|odi|csk|rcb|mi|scoreboard|match\s+score|f1|fi\s+scorr?e|formula\s*1|grand\s+prix|verstappen|hamilton|norris|leclerc|tr+ad+ing|ch+a+rt|btc|bitcoin|eth|ethereum|sol|crypto|candlestick|vodafone|idea|tcs|reliance|infosys|tata|hdfc|zomato|nifty|sensex|tesla|apple|nvidia|share|stock|gold|weather|rain|temp|temperature|forecast|currency|usd|inr|eur|gbp|dollar|rupee|exchange|convert|timer|pomodoro|countdown|stopwatch|calc|calculator|world\s+clock|timezone)\b/i;

const ORDINAL_MAP = [
  { idx: 0, words: ['first', '1st', 'one', '1', 'ondru', 'onnu', 'modhal'] },
  { idx: 1, words: ['second', '2nd', 'two', '2', 'rendu', 'irandu'] },
  { idx: 2, words: ['third', '3rd', 'three', '3', 'moonu', 'moondru'] },
  { idx: 3, words: ['fourth', '4th', 'four', '4', 'naalu', 'naangu'] },
];

function collapseRepeats(word) {
  return word.replace(/(.)\1{2,}/g, '$1$1').replace(/rr+/g, 'r');
}

function editDist(a, b) {
  if (Math.abs(a.length - b.length) > 3) return 99;
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] =
        a[i - 1] === b[j - 1]
          ? dp[i - 1][j - 1]
          : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
    }
  }
  return dp[a.length][b.length];
}

function fuzzyMatchWord(tokens, targets) {
  for (const rawTok of tokens) {
    const tok = collapseRepeats(rawTok);
    if (tok.length < 3) continue;
    for (const rawTgt of targets) {
      const tgt = rawTgt.toLowerCase();
      if (tok === tgt || rawTok === tgt) return true;
      if (tgt.length >= 6 && (editDist(tok, tgt) <= 2 || editDist(rawTok, tgt) <= 2)) return true;
      if (tgt.length >= 5 && tok.length >= 5 && editDist(tok, tgt) <= 1) return true;
    }
  }
  return false;
}

/**
 * Matches ANY open or registered card — BOTH built-in AND dynamically learned modules!
 * Fixes "close chart", "close trrrading chart", "close idea", etc.
 */
function findCardId(text, cards, learnedModules = [], excludeIds = [], preferOpen = false) {
  const lower = text.toLowerCase();
  const tokens = lower.split(/[^a-z0-9]+/).filter(Boolean);

  // Check learned module cards first (prefer currently open cards when closing!)
  const modCards = cards
    .filter((c) => c.type === 'module' && !excludeIds.includes(c.id))
    .sort((a, b) => (preferOpen ? Number(b.isOpen) - Number(a.isOpen) : 0));

  for (const card of modCards) {
    const mod = learnedModules.find((m) => m.id === card.moduleId);
    const words = [
      ...card.title.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length >= 3),
      ...(mod?.keywords || []),
    ];
    if (lower.includes(card.title.toLowerCase()) || fuzzyMatchWord(tokens, words)) {
      return card.id;
    }
  }

  for (const alias of CARD_ALIASES) {
    if (excludeIds.includes(alias.id)) continue;
    if (fuzzyMatchWord(tokens, alias.words)) return alias.id;
  }
  return null;
}

function findExternalSite(text) {
  const lower = text.toLowerCase();
  const tokens = lower.split(/[^a-z0-9]+/).filter(Boolean);
  for (const site of EXTERNAL_SITES) {
    if (fuzzyMatchWord(tokens, site.words)) return site;
  }
  return null;
}

function findPosition(text) {
  const lower = text.toLowerCase().replace(/\btob\b/g, 'top').replace(/\bbot\b/g, 'bottom');
  if (/(top\s+left|left\s+top|up\s+left|left\s+up)/i.test(lower)) return { name: 'top left', ...POSITION_SLOTS['top left'] };
  if (/(top\s+right|right\s+top|up\s+right|right\s+up)/i.test(lower)) return { name: 'top right', ...POSITION_SLOTS['top right'] };
  if (/(bottom\s+left|left\s+bottom|down\s+left|left\s+down)/i.test(lower)) return { name: 'bottom left', ...POSITION_SLOTS['bottom left'] };
  if (/(bottom\s+right|right\s+bottom|down\s+right|right\s+down)/i.test(lower)) return { name: 'bottom right', ...POSITION_SLOTS['bottom right'] };
  if (/\bleft\b/i.test(lower)) return { name: 'left', ...POSITION_SLOTS.left };
  if (/\bright\b/i.test(lower)) return { name: 'right', ...POSITION_SLOTS.right };
  if (/\bcenter\b|\bmiddle\b/i.test(lower)) return { name: 'center', ...POSITION_SLOTS.center };
  if (/\btop\b/i.test(lower)) return { name: 'top', ...POSITION_SLOTS.top };
  if (/\bbottom\b|\bdown\b/i.test(lower)) return { name: 'bottom', ...POSITION_SLOTS.bottom };
  return null;
}

function findRelativePlacement(text, cards, learnedModules, subjectCardId) {
  const lower = text.toLowerCase().replace(/\bnderr?\b/g, 'under');
  const patterns = [
    { relation: 'below', regex: /(?:down\s+under|under|below|beneath|keela)\s+(?:the\s+)?([a-z0-9]+)/i },
    { relation: 'above', regex: /(?:above|over|top\s+of|mela)\s+(?:the\s+)?([a-z0-9]+)/i },
    { relation: 'right_of', regex: /(?:right\s+of|next\s+to|beside|after)\s+(?:the\s+)?([a-z0-9]+)/i },
    { relation: 'left_of', regex: /(?:left\s+of|before)\s+(?:the\s+)?([a-z0-9]+)/i },
  ];
  for (const p of patterns) {
    const m = lower.match(p.regex);
    if (!m) continue;
    const anchorId = findCardId(m[1], cards, learnedModules, [subjectCardId]);
    if (anchorId) {
      const anchorCard = cards.find((c) => c.id === anchorId);
      if (anchorCard) return { relation: p.relation, anchorCard };
    }
  }
  return null;
}

function findSize(text) {
  const lower = text.toLowerCase();
  for (const [key, size] of Object.entries(SIZE_PRESETS)) {
    if (new RegExp(`\\b${key}\\b`, 'i').test(lower)) return { name: key, ...size };
  }
  if (/(expand|perusu|bigger|wide)/i.test(lower)) return { name: 'big', ...SIZE_PRESETS.big };
  if (/(shrink|chinna|smaller)/i.test(lower)) return { name: 'small', ...SIZE_PRESETS.small };
  return null;
}

function findOrdinal(text) {
  const lower = text.toLowerCase();
  for (const entry of ORDINAL_MAP) {
    if (entry.words.some((w) => new RegExp(`\\b${w}\\b`, 'i').test(lower))) return entry.idx;
  }
  return -1;
}

function findEnginePart(text) {
  const lower = text.toLowerCase();
  for (const part of ENGINE_PARTS) {
    if (part.aliases.some((a) => new RegExp(`\\b${a}\\b`, 'i').test(lower))) return part;
  }
  return null;
}

function resolvePlacement(text, cards, learnedModules, subjectCardId, w = 22.5, h = 35) {
  const rel = findRelativePlacement(text, cards, learnedModules, subjectCardId);
  if (rel) {
    const coords = computeRelativePlacement(rel.anchorCard, rel.relation, w, h);
    const lbl =
      rel.relation === 'below'
        ? 'under'
        : rel.relation === 'above'
          ? 'above'
          : rel.relation === 'right_of'
            ? 'right of'
            : 'left of';
    return { coords, desc: `${lbl} ${rel.anchorCard.title}` };
  }
  const abs = findPosition(text);
  if (abs) return { coords: { x: abs.x, y: abs.y }, desc: abs.name };
  return { coords: null, desc: '' };
}

let replyIdx = 0;
function pick(list) {
  const out = list[replyIdx % list.length];
  replyIdx += 1;
  return out;
}

export function parseUltronCommand(rawText, ctx) {
  const text = rawText.trim();
  const lower = text.toLowerCase();
  const { cards, learnedModules, pendingApprovals, overlayOpen, selectedApprovalId, awayMode } = ctx;

  // 1. SAFETY GUARDS
  if (/(\.env|system32|\/etc\/|secret|api[_\s]?key|password|rm\s+-rf|delete\s+system|blocked\s+folder)/i.test(lower)) {
    return {
      action: { type: 'SELECT_PART', partId: 'monitor' },
      reply: 'Denied sir. Blocked folders & secrets hard-locked.',
      engineMode: 'watching',
    };
  }
  if (/(send|reply|forward|write).*(email|mail)/i.test(lower) && /(manova|partner|manovamano444@gmail\.com|santhiyaroser@gmail\.com|to me|enakku)/i.test(lower)) {
    return { action: { type: 'NONE' }, reply: '', engineMode: 'thinking' };
  }
  if (/(check|read|show|open).*(inbox|email|mail)/i.test(lower) && !/gmail/i.test(lower)) {
    return { action: { type: 'NONE' }, reply: '', engineMode: 'thinking' };
  }
  if (/send\s+(email|mail|whatsapp|message|post)\s*(now|directly|without)/i.test(lower) || /auto\s*send/i.test(lower)) {
    return {
      action: { type: 'OPEN_OVERLAY' },
      reply: 'External send locked. Review & approve first.',
      engineMode: 'watching',
    };
  }

  // 2. CLOSE commands (FIXED: matches BOTH built-in AND open learned modules with typo tolerance!)
  if (/^(close|moodu|hide|remove|dismiss|shut)\b/i.test(lower)) {
    if (/\ball\b/i.test(lower)) {
      return { action: { type: 'CLEAR_CARDS' }, reply: 'Cleared all cards. Pure 3D engine back.', engineMode: 'watching' };
    }
    const targetId = findCardId(lower, cards, learnedModules, [], true);
    if (targetId && !lower.includes('overlay')) {
      const targetCard = cards.find((c) => c.id === targetId);
      return {
        action: { type: 'CLOSE_CARD', cardId: targetId },
        reply: `Closed ${targetCard?.title || targetId}.`,
        engineMode: 'watching',
      };
    }
    if (overlayOpen || selectedApprovalId) {
      return { action: { type: 'CLOSE_OVERLAY' }, reply: 'Closed overlay.', engineMode: 'watching' };
    }
    // Fallback: close top-most currently open card if any!
    const topOpen = cards.filter((c) => c.isOpen).sort((a, b) => (b.z || 0) - (a.z || 0))[0];
    if (topOpen) {
      return {
        action: { type: 'CLOSE_CARD', cardId: topOpen.id },
        reply: `Closed ${topOpen.title}.`,
        engineMode: 'watching',
      };
    }
    return { action: { type: 'NONE' }, reply: 'Nothing is open right now Manova.', engineMode: 'watching' };
  }

  // 3. 3D Engine reset / part inspection
  if (/(reset\s+3d|reset\s+engine|reset\s+view|center\s+engine)/i.test(lower)) {
    return { action: { type: 'RESET_3D' }, reply: '3D camera reset.', engineMode: 'watching' };
  }
  if (
    /(what\s+is|what\s+does|inspect|touch|explain|highlight|point\s+to)\b/i.test(lower) ||
    /^(brain|memory|safety\s+lock|flywheel|crankshaft|output\s+shaft)$/i.test(lower)
  ) {
    const part = findEnginePart(lower);
    if (part && !/\bcard\b/i.test(lower)) {
      return { action: { type: 'SELECT_PART', partId: part.id }, reply: `${part.name} — ${part.role}`, engineMode: 'thinking' };
    }
  }

  // PC browser commands go to backend (Ultron PC agent), not cards/popups
  if (/(browser|pc)/i.test(lower) && /(open|go|pannu|show)/i.test(lower) && !/live view/i.test(lower)) {
    return { action: { type: 'NONE' }, reply: '', engineMode: 'executing' };
  }
  if (/youtube/i.test(lower) && /(open|pannu)/i.test(lower) && !/card/i.test(lower)) {
    return { action: { type: 'NONE' }, reply: '', engineMode: 'executing' };
  }
  if (/^(workflow|website)$/i.test(lower.trim()) || /go to website/i.test(lower)) {
    return { action: { type: 'NONE' }, reply: '', engineMode: 'executing' };
  }

  // 4. Media / Cartoon / Video Search ("open tom and jerrrry in carrds", "play ...", "watch ...")
  if (/(youtube|tom\s+and\s+jerr*y|cartoon|movie|song|music|video|watch|play)\b/i.test(lower) && !KNOWN_WIDGET_RE.test(lower)) {
    const cleaned = text
      .replace(/^(open|show|play|watch|search|find)\s+/i, '')
      .replace(/\s+in\s+carr?ds?$/i, '')
      .replace(/jerr+y/i, 'jerry')
      .trim() || 'Tom and Jerry';
    return {
      action: { type: 'OPEN_YOUTUBE_CARD', query: cleaned.replace(/^youtube\s+/i, '').replace(/\s+card$/i, '') },
      reply: `Opened YouTube card sir: ${cleaned}`,
      engineMode: 'watching',
    };
  }

  // 5. External Site Launchers (YouTube, Google, GitHub, etc.)
  const extSite = findExternalSite(text);
  if (extSite) {
    return {
      action: { type: 'NONE' },
      reply: `Browsers block auto-popups without a tap — click to open ${extSite.name}.`,
      link: { label: `Open ${extSite.name}`, url: extSite.url },
      engineMode: 'watching',
    };
  }

  // 6. APPROVAL OVERLAY actions
  if (lower.includes('copy') && (overlayOpen || selectedApprovalId || lower.includes('draft') || lower.includes('code'))) {
    return { action: { type: 'COPY_APPROVAL' }, reply: 'Copied to clipboard.', engineMode: 'watching' };
  }
  if (/\b(approve|install|ok\s+sollu|accept)\b/i.test(lower) && !lower.includes('move')) {
    const idx = findOrdinal(lower);
    if (idx >= 0 || selectedApprovalId || overlayOpen || lower.includes('install')) {
      return { action: { type: 'DECIDE_APPROVAL', decision: 'approved', index: idx }, reply: 'Approved.', engineMode: 'executing' };
    }
  }
  if (/\b(reject|decline|drop)\b/i.test(lower) && (overlayOpen || selectedApprovalId || findOrdinal(lower) >= 0)) {
    return { action: { type: 'DECIDE_APPROVAL', decision: 'rejected', index: findOrdinal(lower) }, reply: 'Rejected.', engineMode: 'watching' };
  }
  if (
    (overlayOpen || lower.includes('approval')) &&
    findOrdinal(lower) >= 0 &&
    /(first|second|third|fourth|1st|2nd|3rd|4th|open|tap|detail|show|\b1\b|\b2\b|\b3\b|\b4\b)/i.test(lower)
  ) {
    const idx = findOrdinal(lower);
    if (idx < pendingApprovals.length) {
      return { action: { type: 'SELECT_APPROVAL_INDEX', index: idx }, reply: `Opening approval #${idx + 1}.`, engineMode: 'thinking' };
    }
  }

  // Strip relative placement anchor phrases before extracting subject card
  const subjectText = text
    .replace(/\b(?:down\s+under|under|nderr?|below|beneath|keela|above|over|top\s+of|mela|right\s+of|next\s+to|beside|after|left\s+of|before)\s+(?:the\s+)?[a-z0-9\s]+$/i, '')
    .trim();

  // 7. Specific stock chart check BEFORE generic learned crypto chart match!
  // Fixes "Show me live trading chart of vodafone idea" / "show the idea share chart"
  if (STOCK_RE.test(subjectText)) {
    const size = findSize(subjectText);
    const { coords, desc } = resolvePlacement(text, cards, learnedModules, 'pending-stock', size?.w || 23, size?.h || 37);
    const existingStock = learnedModules.find((m) =>
      m.keywords?.some((k) => k !== 'chart' && k !== 'stock' && k !== 'share' && new RegExp(`\\b${k}\\b`, 'i').test(subjectText))
    );
    if (existingStock) {
      return {
        action: { type: 'OPEN_LEARNED_MODULE', moduleId: existingStock.id, coords, size },
        reply: `Opened ${existingStock.name}${desc ? ` (${desc})` : ''}.`,
        engineMode: 'executing',
      };
    }
    return {
      action: {
        type: 'PROPOSE_NEW_MODULE',
        request: text,
        coords: coords || POSITION_SLOTS['top right'],
        size: size || { w: 23, h: 37 },
        placementDesc: desc || 'right',
      },
      reply: `Built dedicated share chart module — tap Review & Install to inspect & mount.`,
      engineMode: 'thinking',
    };
  }

  if (/\bchart\b/i.test(lower) && !STOCK_RE.test(subjectText)) {
    return { action: { type: 'OPEN_CHART_CARD' }, reply: 'Opened chart card sir.', engineMode: 'watching' };
  }

  if (/(show|open).*(ultron pc|live view|pc screen)|^live view$/i.test(lower)) {
    return { action: { type: 'NONE' }, reply: 'Sir, PC live view remove panniten. Bandwidth save. Site open panna sollunga, PC browser-la open panren.', engineMode: 'watching' };
  }

  // 8. Built-In Core Cards (fuzzy typo tolerant)
  const builtinOnly = CARD_ALIASES.find((a) => fuzzyMatchWord(subjectText.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean), a.words));
  const isOpenMove = /(open|show|display|create|make|build|add|spawn|new|move|shift|put|place|tab|card|kaatu|vachu)/i.test(lower);

  if (builtinOnly) {
    const builtinId = builtinOnly.id;
    if (builtinId === 'approvals' && !/(move|left|right|top|bottom|under|above|big|small)/i.test(lower)) {
      return {
        action: { type: 'OPEN_OVERLAY' },
        reply: `${pendingApprovals.length} pending approvals ready.`,
        engineMode: 'thinking',
      };
    }
    if (isOpenMove) {
      const existingCard = cards.find((c) => c.id === builtinId);
      const size = findSize(subjectText);
      const { coords, desc } = resolvePlacement(text, cards, learnedModules, builtinId, size?.w || existingCard?.w || 22.5, size?.h || existingCard?.h || 32);
      return {
        action: {
          type: 'UPDATE_CARD',
          cardId: builtinId,
          patch: {
            isOpen: true,
            isMinimized: false,
            ...(coords ? { x: coords.x, y: coords.y } : {}),
            ...(size ? { w: size.w, h: size.h } : {}),
          },
        },
        reply: desc ? `${existingCard?.title || builtinId} placed ${desc}.` : `Opened ${existingCard?.title || builtinId}.`,
        engineMode: 'executing',
      };
    }
  }

  // 9. Self-edit learned module
  if (/^(edit|modify|update|change|customize)\b/i.test(lower)) {
    const targetMod = findLearnedModule(text, learnedModules);
    if (targetMod) {
      return {
        action: { type: 'PROPOSE_MODULE_EDIT', moduleId: targetMod.id, instruction: text },
        reply: `Drafted update for "${targetMod.name}" — tap Review & Install.`,
        engineMode: 'thinking',
      };
    }
  }

  // 10. Real Tool Shortcuts
  const taskMatch = text.match(/^(?:add|create|new)\s+task[:\s]+(.+)/i);
  if (taskMatch) {
    return { action: { type: 'ADD_TASK', title: taskMatch[1].trim() }, reply: `Added task: "${taskMatch[1].trim()}".`, engineMode: 'executing' };
  }
  const leadMatch = text.match(/^(?:save|add|new)\s+lead[:\s]+(.+)/i);
  if (leadMatch) {
    return { action: { type: 'ADD_LEAD', name: leadMatch[1].trim() }, reply: `Saved lead: "${leadMatch[1].trim()}".`, engineMode: 'executing' };
  }
  const draftMatch = text.match(/^draft\s+(.+)/i);
  if (draftMatch) {
    return { action: { type: 'CREATE_DRAFT_APPROVAL', topic: draftMatch[1].trim() }, reply: `Draft queued in Approvals.`, engineMode: 'thinking' };
  }

  // 11. Screen cleanup / autonomous mode
  if (/(focus\s+engine|clear\s+screen|hide\s+all|engine\s+only|clean\s+screen)/i.test(lower)) {
    return { action: { type: 'CLEAR_CARDS' }, reply: 'Screen cleared — pure 3D core.', engineMode: 'watching' };
  }
  if (/(reset\s+layout)/i.test(lower)) {
    return { action: { type: 'RESET_LAYOUT' }, reply: 'Layout reset.', engineMode: 'watching' };
  }
  if (/(take\s*over|away\s+mode|autonomous|autonomy)/i.test(lower)) {
    return { action: { type: 'TOGGLE_AWAY', value: true }, reply: 'Autonomous mode active. Nothing leaves without your OK.', engineMode: 'executing' };
  }
  if (/(standby|i'?m\s+back|stop\s+away|manual)/i.test(lower)) {
    return { action: { type: 'TOGGLE_AWAY', value: false }, reply: 'Standing by Manova.', engineMode: 'watching' };
  }

  // 12. Open already-learned module (crypto, cricket, f1, etc.)
  const existingMod = findLearnedModule(subjectText, learnedModules);
  if (existingMod && isOpenMove) {
    const size = findSize(subjectText);
    const { coords, desc } = resolvePlacement(text, cards, learnedModules, existingMod.id, size?.w || 22.8, size?.h || 37);
    return {
      action: { type: 'OPEN_LEARNED_MODULE', moduleId: existingMod.id, coords, size },
      reply: desc ? `Opened ${existingMod.name} (${desc}).` : `Opened ${existingMod.name}.`,
      engineMode: 'executing',
    };
  }

  // 13. Known widget synthesis (Cricket, F1, Crypto, Weather, Currency, Timer, Calc, World Clock) or explicit build command
  const explicitWidgetBuild = /\b(build|code|create|make)\s+(?:a\s+|me\s+)?(?:new\s+)?[a-z0-9\s]{2,22}\s+(widget|module|tracker|counter|calculator|timer|board)\b/i.test(text);
  if (KNOWN_WIDGET_RE.test(subjectText) || explicitWidgetBuild) {
    const size = findSize(subjectText);
    const { coords, desc } = resolvePlacement(text, cards, learnedModules, 'pending-new-module', size?.w || 22.8, size?.h || 37);
    return {
      action: {
        type: 'PROPOSE_NEW_MODULE',
        request: text,
        coords: coords || POSITION_SLOTS['top right'],
        size: size || { w: 22.8, h: 37 },
        placementDesc: desc || 'right',
      },
      reply: `Widget drafted — tap Review & Install (${desc || 'right'}).`,
      engineMode: 'thinking',
    };
  }

  // 14. Natural, varied, short JARVIS conversational replies (NO repetitive boilerplate!)
  if (/^(ok|okay|k|cool|fine|got it|done|super|nice|good|great|thanks|thank you|nandri)\b[!.]*$/i.test(lower)) {
    return {
      action: { type: 'NONE' },
      reply: pick(['Ready whenever you are, Manova.', 'All set. Next command?', 'Standing by — just say the word.']),
      engineMode: 'watching',
    };
  }
  if (/(what\s+(are\s+)?you\s+doing|enna\s+panra|status|how\s+are\s+you)/i.test(lower)) {
    return {
      action: { type: 'NONE' },
      reply: `${awayMode ? 'Running autonomous checks' : 'Monitoring the 3D core'} — ${pendingApprovals.length} approvals waiting, ${learnedModules.length} learned modules ready.`,
      engineMode: 'thinking',
    };
  }
  if (/(what\s+can\s+you\s+do|help|commands|enna\s+mudiyum)/i.test(lower)) {
    return {
      action: { type: 'NONE' },
      reply: 'Open/move/close cards (Tasks, Leads, Approvals), build sandboxed modules (Cricket, F1, Vodafone Idea, BTC, Weather, Timer, Calc), launch sites (YouTube), and inspect my 3D engine parts. Tap "Sign In" above for free-form LLM reasoning.',
      engineMode: 'thinking',
    };
  }
  if (/(vanakkam|hi\b|hello|hey|morning|ultron|jarvis|bro|machan)/i.test(lower)) {
    return {
      action: { type: 'NONE' },
      reply: pick(['Vanakkam Manova. What are we building?', 'Online and ready. What do you need?', 'Right here, Manova. Go ahead.']),
      engineMode: 'thinking',
    };
  }

  // Concise honest fallback — points to the single Sign In button instead of repeating paragraphs!
  return {
    action: { type: 'NONE' },
    reply: `That needs the live AI brain connected — tap "Sign In" in the chat bar above (free-form reasoning isn't active in local mode).`,
    engineMode: 'watching',
  };
}
