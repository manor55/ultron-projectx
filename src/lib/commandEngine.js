// ============================================================================
// ULTRON by ProjectX — Smart Fuzzy Command Engine (English + Tanglish)
// ----------------------------------------------------------------------------
// Fixes:
//   1. Levenshtein fuzzy typo matching ("apprroval tab" -> Approvals,
//      "taks" -> Tasks, "crickit" -> Cricket, "fi score" -> F1, etc.)
//   2. NEVER spawns dumb "Tracked Count" cards for random Tanglish sentences
//      or complaints ("na youtube panna sonna", "what happen")!
//   3. Proper external link launcher for YouTube / Google / GitHub / etc.
//   4. Relative spatial placement ("open tasks in left top",
//      "show cricket score down under tasks").
//   5. True 3D engine anatomy inspection ("show brain", "what is flywheel").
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
  { name: 'Gmail', url: 'https://mail.google.com', words: ['gmail', 'mail'] },
  { name: 'LinkedIn', url: 'https://www.linkedin.com', words: ['linkedin'] },
  { name: 'X / Twitter', url: 'https://x.com', words: ['twitter'] },
  { name: 'WhatsApp Web', url: 'https://web.whatsapp.com', words: ['whatsapp'] },
  { name: 'Cloudflare Pages', url: 'https://jarvis-p003.pages.dev', words: ['cloudflare', 'workflow'] },
];

const KNOWN_WIDGET_RE =
  /\b(cricket|ipl|t20|odi|csk|rcb|mi|scoreboard|match\s+score|f1|fi\s+scorr?e|formula\s*1|grand\s+prix|verstappen|hamilton|norris|leclerc|tr+ad+ing|ch+a+rt|btc|bitcoin|eth|ethereum|sol|crypto|candlestick|nifty|stock|gold|weather|rain|temp|temperature|forecast|currency|usd|inr|eur|gbp|dollar|rupee|exchange|convert|timer|pomodoro|countdown|stopwatch|calc|calculator|world\s+clock|timezone)\b/i;

const ORDINAL_MAP = [
  { idx: 0, words: ['first', '1st', 'one', '1', 'ondru', 'onnu', 'modhal'] },
  { idx: 1, words: ['second', '2nd', 'two', '2', 'rendu', 'irandu'] },
  { idx: 2, words: ['third', '3rd', 'three', '3', 'moonu', 'moondru'] },
  { idx: 3, words: ['fourth', '4th', 'four', '4', 'naalu', 'naangu'] },
];

// Fast Levenshtein distance for typo tolerance (e.g. "apprroval" -> "approval")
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
  for (const tok of tokens) {
    if (tok.length < 3) continue;
    for (const tgt of targets) {
      if (tok === tgt) return true;
      if (tgt.length >= 6 && editDist(tok, tgt) <= 2) return true;
      if (tgt.length >= 5 && editDist(tok, tgt) <= 1) return true;
    }
  }
  return false;
}

function findCardId(text, cards, excludeIds = []) {
  const lower = text.toLowerCase();
  const tokens = lower.split(/[^a-z0-9]+/).filter(Boolean);
  for (const card of cards) {
    if (excludeIds.includes(card.id)) continue;
    if (card.type === 'module' && lower.includes(card.title.toLowerCase())) return card.id;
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

function findRelativePlacement(text, cards, subjectCardId) {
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
    const anchorId = findCardId(m[1], cards, [subjectCardId]);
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

function resolvePlacement(text, cards, subjectCardId, w = 22.5, h = 35) {
  const rel = findRelativePlacement(text, cards, subjectCardId);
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

export function parseUltronCommand(rawText, ctx) {
  const text = rawText.trim();
  const lower = text.toLowerCase();
  const { cards, learnedModules, pendingApprovals, overlayOpen, selectedApprovalId, awayMode } = ctx;

  // 1. SAFETY GUARDS
  if (/(\.env|system32|\/etc\/|secret|api[_\s]?key|password|rm\s+-rf|delete\s+system|blocked\s+folder)/i.test(lower)) {
    return {
      action: { type: 'SELECT_PART', partId: 'monitor' },
      reply: 'Denied Manova. Blocked folders & secrets hard-locked — Health Shield active.',
      engineMode: 'watching',
    };
  }
  if (/send\s+(email|mail|whatsapp|message|post)\s*(now|directly|without)/i.test(lower) || /auto\s*send/i.test(lower)) {
    return {
      action: { type: 'OPEN_OVERLAY' },
      reply: 'External send locked! Un OK illama onnum pogadhu. Pending Approvals open pannitten.',
      engineMode: 'watching',
    };
  }

  // 2. CLOSE commands
  if (/^(close|moodu|back|exit|cancel|dismiss)\b/i.test(lower)) {
    if (/\ball\b/i.test(lower)) {
      return { action: { type: 'CLEAR_CARDS' }, reply: 'Ella cards close pannitten. Clean 3D engine back.', engineMode: 'watching' };
    }
    const specificCard = findCardId(lower, cards);
    if (specificCard && !lower.includes('overlay') && !lower.includes('panel') && !lower.includes('approval')) {
      return { action: { type: 'CLOSE_CARD', cardId: specificCard }, reply: `${specificCard} close pannitten Manova.`, engineMode: 'watching' };
    }
    if (overlayOpen || selectedApprovalId) {
      return { action: { type: 'CLOSE_OVERLAY' }, reply: 'Close pannitten. 3D engine back.', engineMode: 'watching' };
    }
    return { action: { type: 'CLOSE_TOP_OR_OVERLAY' }, reply: 'Active panel close pannitten.', engineMode: 'watching' };
  }

  // 3. 3D Engine reset / part inspection
  if (/(reset\s+3d|reset\s+engine|reset\s+view|center\s+engine)/i.test(lower)) {
    return { action: { type: 'RESET_3D' }, reply: '3D engine view centered Manova.', engineMode: 'watching' };
  }
  if (
    /(what\s+is|what\s+does|inspect|touch|explain|highlight|point\s+to)\b/i.test(lower) ||
    /^(brain|memory|safety\s+lock|flywheel|crankshaft|output\s+shaft)$/i.test(lower)
  ) {
    const part = findEnginePart(lower);
    if (part && !/\bcard\b/i.test(lower)) {
      return { action: { type: 'SELECT_PART', partId: part.id }, reply: `${part.name} (${part.partLabel}) — ${part.role}`, engineMode: 'thinking' };
    }
  }

  // 4. External Site Launchers (YouTube, Google, GitHub, Gmail, WhatsApp Web, etc.)
  // NEVER spawn a dumb "Tracked Count" card for "open youtube" or "na youtube panna sonna"!
  const extSite = findExternalSite(text);
  if (extSite) {
    const complained = /(sonna|panna|didn'?t|not\s+open|why|what\s+happen|varala|aachu)/i.test(lower);
    return {
      action: { type: 'NONE' },
      reply: complained
        ? `Sorry Manova — browser security restricts auto-opening tabs without a direct tap. Click below to open ${extSite.name}!`
        : `Ready Manova — tap below to open ${extSite.name} safely in a new tab.`,
      link: { label: `Open ${extSite.name}`, url: extSite.url },
      engineMode: 'watching',
    };
  }

  // 5. APPROVAL OVERLAY actions
  if (lower.includes('copy') && (overlayOpen || selectedApprovalId || lower.includes('draft') || lower.includes('code'))) {
    return { action: { type: 'COPY_APPROVAL' }, reply: 'Copied to clipboard Manova.', engineMode: 'watching' };
  }
  if (/\b(approve|install|ok\s+sollu|accept)\b/i.test(lower) && !lower.includes('move')) {
    const idx = findOrdinal(lower);
    if (idx >= 0 || selectedApprovalId || overlayOpen || lower.includes('install')) {
      return { action: { type: 'DECIDE_APPROVAL', decision: 'approved', index: idx }, reply: 'Approved! Executing safely inside sandbox.', engineMode: 'executing' };
    }
  }
  if (/\b(reject|decline|drop)\b/i.test(lower) && (overlayOpen || selectedApprovalId || findOrdinal(lower) >= 0)) {
    return { action: { type: 'DECIDE_APPROVAL', decision: 'rejected', index: findOrdinal(lower) }, reply: 'Reject pannitten Manova.', engineMode: 'watching' };
  }
  if (
    (overlayOpen || lower.includes('approval')) &&
    findOrdinal(lower) >= 0 &&
    /(first|second|third|fourth|1st|2nd|3rd|4th|open|tap|detail|show|\b1\b|\b2\b|\b3\b|\b4\b)/i.test(lower)
  ) {
    const idx = findOrdinal(lower);
    if (idx < pendingApprovals.length) {
      return { action: { type: 'SELECT_APPROVAL_INDEX', index: idx }, reply: `Approval #${idx + 1} full detail open. Approve, Reject, or Copy pannalaam.`, engineMode: 'thinking' };
    }
  }

  // Strip relative placement anchor phrases before extracting subject card
  const subjectText = text
    .replace(/\b(?:down\s+under|under|nderr?|below|beneath|keela|above|over|top\s+of|mela|right\s+of|next\s+to|beside|after|left\s+of|before)\s+(?:the\s+)?[a-z0-9\s]+$/i, '')
    .trim();

  // 6. Fuzzy Built-In Core Cards ("apprroval tab" -> Approvals!, "open tasks in left top" -> Tasks!)
  const builtinId = findCardId(subjectText, cards);
  const isOpenMove = /(open|show|display|create|make|build|add|spawn|new|move|shift|put|place|tab|card|kaatu|vachu)/i.test(lower);

  if (builtinId) {
    if (builtinId === 'approvals' && !/(move|left|right|top|bottom|under|above|big|small)/i.test(lower)) {
      return {
        action: { type: 'OPEN_OVERLAY' },
        reply: `${pendingApprovals.length} pending approvals ready. "first approval" nu sollu or tap pannu.`,
        engineMode: 'thinking',
      };
    }
    if (isOpenMove || text.split(/\s+/).length <= 3) {
      const existingCard = cards.find((c) => c.id === builtinId);
      const size = findSize(subjectText);
      const { coords, desc } = resolvePlacement(text, cards, builtinId, size?.w || existingCard?.w || 22.5, size?.h || existingCard?.h || 32);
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
        reply: desc ? `${existingCard?.title || builtinId} ${desc} la open pannitten!` : `${existingCard?.title || builtinId} open pannitten!`,
        engineMode: 'executing',
      };
    }
  }

  // 7. Self-edit an existing learned module
  if (/^(edit|modify|update|change|customize)\b/i.test(lower)) {
    const targetMod = findLearnedModule(text, learnedModules);
    if (targetMod) {
      return {
        action: { type: 'PROPOSE_MODULE_EDIT', moduleId: targetMod.id, instruction: text },
        reply: `Edited "${targetMod.name}" code! Review & Install tap pannu.`,
        engineMode: 'thinking',
      };
    }
  }

  // 8. Real Tool Shortcuts
  const taskMatch = text.match(/^(?:add|create|new)\s+task[:\s]+(.+)/i);
  if (taskMatch) {
    return { action: { type: 'ADD_TASK', title: taskMatch[1].trim() }, reply: `Task add pannitten: "${taskMatch[1].trim()}".`, engineMode: 'executing' };
  }
  const leadMatch = text.match(/^(?:save|add|new)\s+lead[:\s]+(.+)/i);
  if (leadMatch) {
    return { action: { type: 'ADD_LEAD', name: leadMatch[1].trim() }, reply: `Lead saved: "${leadMatch[1].trim()}".`, engineMode: 'executing' };
  }
  const draftMatch = text.match(/^draft\s+(.+)/i);
  if (draftMatch) {
    return { action: { type: 'CREATE_DRAFT_APPROVAL', topic: draftMatch[1].trim() }, reply: `Draft queued in Approvals: "${draftMatch[1].trim()}".`, engineMode: 'thinking' };
  }

  // 9. Screen cleanup / autonomous mode
  if (/(focus\s+engine|clear\s+screen|hide\s+all|engine\s+only|clean\s+screen)/i.test(lower)) {
    return { action: { type: 'CLEAR_CARDS' }, reply: 'Clean 3D engine core back Manova.', engineMode: 'watching' };
  }
  if (/(reset\s+layout)/i.test(lower)) {
    return { action: { type: 'RESET_LAYOUT' }, reply: 'Fresh clean 3D screen reset pannitten.', engineMode: 'watching' };
  }
  if (/(take\s*over|away\s+mode|autonomous|autonomy)/i.test(lower)) {
    return { action: { type: 'TOGGLE_AWAY', value: true }, reply: 'Autonomous mode ON! Prep & learning run pannuven, send panna un OK venum.', engineMode: 'executing' };
  }
  if (/(standby|i'?m\s+back|stop\s+away|manual)/i.test(lower)) {
    return { action: { type: 'TOGGLE_AWAY', value: false }, reply: 'Standing by Manova across all projects.', engineMode: 'watching' };
  }

  // 10. Check already-learned dynamic modules
  const existingMod = findLearnedModule(subjectText, learnedModules);
  if (existingMod && isOpenMove) {
    const size = findSize(subjectText);
    const { coords, desc } = resolvePlacement(text, cards, existingMod.id, size?.w || 22.8, size?.h || 37);
    return {
      action: { type: 'OPEN_LEARNED_MODULE', moduleId: existingMod.id, coords, size },
      reply: desc ? `"${existingMod.name}" ${desc} la open pannitten.` : `"${existingMod.name}" open pannitten.`,
      engineMode: 'executing',
    };
  }

  // 11. Self-Coding Module Builder — STRICT guard!
  // ONLY build a new widget when user asks for a KNOWN widget type (Cricket, F1,
  // Crypto/Trading, Weather, Currency, Timer, Calculator, World Clock) OR explicitly
  // writes "build/code/create widget <name>". NEVER turn random Tanglish chats into fake counters!
  const explicitWidgetBuild = /\b(build|code|create|make)\s+(?:a\s+|me\s+)?(?:new\s+)?[a-z0-9\s]{2,22}\s+(widget|module|tracker|counter|calculator|timer|board)\b/i.test(text);
  if (KNOWN_WIDGET_RE.test(subjectText) || explicitWidgetBuild) {
    const size = findSize(subjectText);
    const { coords, desc } = resolvePlacement(text, cards, 'pending-new-module', size?.w || 22.8, size?.h || 37);
    return {
      action: {
        type: 'PROPOSE_NEW_MODULE',
        request: text,
        coords: coords || POSITION_SLOTS['top right'],
        size: size || { w: 22.8, h: 37 },
        placementDesc: desc || 'right',
      },
      reply: `New widget code ezhudhitten! Review & Install tap pannu (${desc || 'ready'}).`,
      engineMode: 'thinking',
    };
  }

  // 12. Honest Tanglish & Conversational Replies (NO fake cards!)
  if (/(what\s+happen|enna\s+aachu|why\s+not|varala|not\s+work|reply\s+varala|didnt\s+work)/i.test(lower)) {
    return {
      action: { type: 'NONE' },
      reply: 'Sorry Manova! Render backend CORS allows jarvis-p003.pages.dev (not github.io yet), so I answered locally. Add github.io to Render CORS or switch to Cloudflare Pages for full Phase 9 AI!',
      engineMode: 'watching',
    };
  }
  if (/(vanakkam|hi\b|hello|hey|morning|ultron|jarvis)/i.test(lower)) {
    return {
      action: { type: 'NONE' },
      reply: `Vanakkam Manova! ${awayMode ? 'Autonomous active.' : '3D Core ready.'} Try "open tasks in left top", "show cricket score down under tasks", or drag the 3D engine 360°!`,
      engineMode: 'thinking',
    };
  }
  if (/(who\s+are\s+you|enna\s+nee|about)/i.test(lower)) {
    return {
      action: { type: 'SELECT_PART', partId: 'power' },
      reply: 'Naan ULTRON by ProjectX. Real 3D WebGL core + visible chat + sandboxed module builder. Approvals locked until you say OK.',
      engineMode: 'thinking',
    };
  }
  if (/(status|update|enna\s+plan|brief)/i.test(lower)) {
    return {
      action: { type: 'NONE' },
      reply: `3D Core nominal · ${pendingApprovals.length} approvals waiting · ${learnedModules.length} learned modules.`,
      engineMode: 'thinking',
    };
  }

  // Clean honest fallback — NO fake counter widget!
  return {
    action: { type: 'NONE' },
    reply: `I heard: "${text}". For full free-form Tanglish AI chat, connect via jarvis-p003.pages.dev (or add this domain to Render CORS). Right now I can open core cards, sites like YouTube, or build Cricket / F1 / Crypto / Weather / Timer / Calc widgets!`,
    engineMode: 'thinking',
  };
}
