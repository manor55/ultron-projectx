// ============================================================================
// ULTRON by ProjectX — Universal JARVIS Command Engine (English + Tanglish)
// ----------------------------------------------------------------------------
// Core principle: NO hardcoded "example" cards!
//   1. Built-in OS cards: Approvals, Tasks, Learned Modules, Leads, Projects,
//      Workers, Activity, Briefing, Chat.
//   2. If Manova asks for something ALREADY LEARNED -> open immediately at
//      the exact requested position ("left top", "down under tasks", etc.)
//   3. If Manova asks to EDIT a learned module -> generate updated code &
//      queue `module-edit` approval for OK!
//   4. If Manova asks for ANYTHING NOT YET LEARNED (cricket score, F1 score,
//      crypto chart, weather, currency, timer, calculator, habit tracker,
//      literally anything!) -> ULTRON codes a brand-new sandboxed widget
//      himself and queues it into Approvals to install & remember forever!
// ============================================================================

import { computeRelativePlacement, POSITION_SLOTS, SIZE_PRESETS } from '../data/cardDefaults';
import { ENGINE_PARTS } from '../components/EngineCore';
import { findLearnedModule } from './moduleEngine';

const CARD_ALIASES = [
  { id: 'approvals', words: ['approval', 'approvals', 'approve'] },
  { id: 'tasks', words: ['task', 'tasks', 'todo', 'to-do'] },
  { id: 'learned', words: ['learned', 'modules', 'module', 'skills', 'skill', 'library'] },
  { id: 'leads', words: ['lead', 'leads', 'client', 'clients'] },
  { id: 'briefing', words: ['briefing', 'brief', 'summary', 'morning'] },
  { id: 'projects', words: ['project', 'projects', 'workflow'] },
  { id: 'workers', words: ['worker', 'workers', 'agent', 'agents', 'team'] },
  { id: 'activity', words: ['activity', 'log', 'logs', 'timeline'] },
  { id: 'chat', words: ['chat', 'messages', 'conversation', 'talk'] },
];

const ORDINAL_MAP = [
  { idx: 0, words: ['first', '1st', 'one', '1', 'ondru', 'onnu', 'modhal'] },
  { idx: 1, words: ['second', '2nd', 'two', '2', 'rendu', 'irandu'] },
  { idx: 2, words: ['third', '3rd', 'three', '3', 'moonu', 'moondru'] },
  { idx: 3, words: ['fourth', '4th', 'four', '4', 'naalu', 'naangu'] },
];

function findCardId(text, cards, excludeIds = []) {
  const lower = text.toLowerCase();
  for (const card of cards) {
    if (excludeIds.includes(card.id)) continue;
    if (card.type === 'module' && lower.includes(card.title.toLowerCase())) return card.id;
  }
  for (const alias of CARD_ALIASES) {
    if (excludeIds.includes(alias.id)) continue;
    if (alias.words.some((w) => new RegExp(`\\b${w.replace(/\s+/g, '\\s+')}\\b`, 'i').test(lower))) {
      return alias.id;
    }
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
      reply: 'Denied Manova. Blocked folder & secrets locked — Health Shield active.',
      engineMode: 'watching',
    };
  }
  if (/send\s+(email|mail|whatsapp|message|post)\s*(now|directly|without)/i.test(lower) || /auto\s*send/i.test(lower)) {
    return {
      action: { type: 'OPEN_OVERLAY' },
      reply: 'External send locked! Un OK illama onnum pogadhu. Approvals open pannitten.',
      engineMode: 'watching',
    };
  }

  // 2. CLOSE command
  if (/^(close|moodu|back|exit|cancel|dismiss)\b/i.test(lower)) {
    if (/\ball\b/i.test(lower)) {
      return { action: { type: 'CLEAR_CARDS' }, reply: 'Ella cards close pannitten. Pure 3D core back.', engineMode: 'watching' };
    }
    const specificCard = findCardId(lower, cards);
    if (specificCard && !lower.includes('overlay') && !lower.includes('panel') && !lower.includes('approval')) {
      return { action: { type: 'CLOSE_CARD', cardId: specificCard }, reply: `${specificCard} close pannitten Manova.`, engineMode: 'watching' };
    }
    if (overlayOpen || selectedApprovalId) {
      return { action: { type: 'CLOSE_OVERLAY' }, reply: 'Close pannitten. 3D engine back.', engineMode: 'watching' };
    }
    if (specificCard) {
      return { action: { type: 'CLOSE_CARD', cardId: specificCard }, reply: `${specificCard} close pannitten.`, engineMode: 'watching' };
    }
    return { action: { type: 'CLOSE_TOP_OR_OVERLAY' }, reply: 'Active panel close pannitten.', engineMode: 'watching' };
  }

  // 3. 3D Engine Reset / Anatomy Part Inspection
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

  // 4. APPROVAL OVERLAY actions
  if (/(show|open|view|list)\s+(pending\s+)?approvals?/i.test(lower) || lower === 'pending approvals' || lower === 'approvals') {
    return {
      action: { type: 'OPEN_OVERLAY' },
      reply: `${pendingApprovals.length} pending approvals ready. "first approval" nu sollu or tap pannu.`,
      engineMode: 'thinking',
    };
  }
  if (lower.includes('copy') && (overlayOpen || selectedApprovalId || lower.includes('draft') || lower.includes('code'))) {
    return { action: { type: 'COPY_APPROVAL' }, reply: 'Copied to clipboard Manova.', engineMode: 'watching' };
  }
  if (/\b(approve|install|ok\s+sollu|accept)\b/i.test(lower) && !lower.includes('move')) {
    const idx = findOrdinal(lower);
    if (idx >= 0 || selectedApprovalId || overlayOpen || lower.includes('install')) {
      return {
        action: { type: 'DECIDE_APPROVAL', decision: 'approved', index: idx },
        reply: 'Approved! Executing safely inside sandbox.',
        engineMode: 'executing',
      };
    }
  }
  if (/\b(reject|decline|drop)\b/i.test(lower) && (overlayOpen || selectedApprovalId || findOrdinal(lower) >= 0)) {
    return {
      action: { type: 'DECIDE_APPROVAL', decision: 'rejected', index: findOrdinal(lower) },
      reply: 'Reject pannitten Manova. Safe ah stop achu.',
      engineMode: 'watching',
    };
  }
  if (
    (overlayOpen || lower.includes('approval')) &&
    findOrdinal(lower) >= 0 &&
    /(first|second|third|fourth|1st|2nd|3rd|4th|open|tap|detail|show|\b1\b|\b2\b|\b3\b|\b4\b)/i.test(lower)
  ) {
    const idx = findOrdinal(lower);
    if (idx < pendingApprovals.length) {
      return {
        action: { type: 'SELECT_APPROVAL_INDEX', index: idx },
        reply: `Approval #${idx + 1} full detail open. Approve, Reject, or Copy pannalaam.`,
        engineMode: 'thinking',
      };
    }
  }

  // 5. SELF-EDIT an already learned module ("edit cricket card make green", "change F1 card add note ...")
  if (/^(edit|modify|update|change|customize)\b/i.test(lower)) {
    const targetMod = findLearnedModule(text, learnedModules);
    if (targetMod) {
      return {
        action: { type: 'PROPOSE_MODULE_EDIT', moduleId: targetMod.id, instruction: text },
        reply: `Edited "${targetMod.name}" code! Approval review la check panni OK sollu.`,
        engineMode: 'thinking',
      };
    }
  }

  // 6. Task / Lead / Draft tool commands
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
    return { action: { type: 'CREATE_DRAFT_APPROVAL', topic: draftMatch[1].trim() }, reply: `Draft queued inside Approvals: "${draftMatch[1].trim()}".`, engineMode: 'thinking' };
  }

  // 7. Reset / Clear / Autonomous mode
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

  // Strip relative placement anchor phrases ("down under tasks", "right of leads", etc.)
  // BEFORE extracting the subject card so "tasks" isn't mistaken for the card to move!
  const subjectText = text
    .replace(/\b(?:down\s+under|under|nderr?|below|beneath|keela|above|over|top\s+of|mela|right\s+of|next\s+to|beside|after|left\s+of|before)\s+(?:the\s+)?[a-z0-9\s]+$/i, '')
    .trim();

  // 8. Check Built-In Core Cards FIRST (Approvals, Tasks, Learned, Leads, Projects, Workers, Activity, Briefing, Chat)
  const builtinId = findCardId(subjectText, cards);
  const isOpenMove = /(open|show|display|create|make|build|add|spawn|new|move|shift|put|place|kaatu|vachu)/i.test(lower);

  if (builtinId && isOpenMove) {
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

  // 9. Resize / Minimize existing card
  if (/(resize|big|large|small|compact|expand|shrink|perusu|chinna|minimize)\b/i.test(lower) && builtinId) {
    if (lower.includes('minimize')) {
      return { action: { type: 'UPDATE_CARD', cardId: builtinId, patch: { isMinimized: true, isOpen: true } }, reply: `${builtinId} minimize pannitten.`, engineMode: 'watching' };
    }
    const size = findSize(subjectText) || { name: 'big', ...SIZE_PRESETS.big };
    return {
      action: { type: 'UPDATE_CARD', cardId: builtinId, patch: { isOpen: true, isMinimized: false, w: size.w, h: size.h } },
      reply: `${builtinId} ${size.name} size pannitten!`,
      engineMode: 'executing',
    };
  }

  // 10. Check ALREADY-LEARNED dynamic modules!
  const existingMod = findLearnedModule(subjectText, learnedModules);
  if (existingMod && isOpenMove) {
    const size = findSize(subjectText);
    const { coords, desc } = resolvePlacement(text, cards, existingMod.id, size?.w || 22.8, size?.h || 37);
    return {
      action: {
        type: 'OPEN_LEARNED_MODULE',
        moduleId: existingMod.id,
        coords,
        size,
      },
      reply: desc
        ? `Already learned! "${existingMod.name}" ${desc} la open pannitten.`
        : `Already learned! "${existingMod.name}" open pannitten.`,
      engineMode: 'executing',
    };
  }

  // 11. UNIVERSAL SELF-CODING! User asked for something ULTRON doesn't have yet
  // (e.g., "show cricket score down under tasks", "F1 score right", "weather",
  // "live trading chart", "currency converter", "timer", "calculator", ANYTHING!)
  const wantsNewCapability =
    isOpenMove ||
    /(cricket|ipl|f1|fi\s+scorr?e|formula|trading|chart|crypto|btc|eth|weather|currency|timer|pomodoro|calc|clock|score|tracker|widget|game|news|counter|board)/i.test(lower);

  if (wantsNewCapability && !/(vanakkam|hi\b|hello|who\s+are\s+you)/i.test(lower)) {
    const size = findSize(text);
    const { coords, desc } = resolvePlacement(text, cards, 'pending-new-module', size?.w || 22.8, size?.h || 37);
    return {
      action: {
        type: 'PROPOSE_NEW_MODULE',
        request: text,
        coords: coords || POSITION_SLOTS['top right'],
        size: size || { w: 22.8, h: 37 },
        placementDesc: desc || 'right',
      },
      reply: `I don't have that yet — naan code ezhudhitten! Review & Install tap pannu (${desc || 'ready'}).`,
      engineMode: 'thinking',
    };
  }

  // 12. Soul / Tanglish Greetings & Fallback
  if (/(vanakkam|hi\b|hello|hey|morning|ultron|jarvis)/i.test(lower)) {
    return {
      action: { type: 'NONE' },
      reply: `Vanakkam Manova! ${awayMode ? 'Autonomous active.' : '24/7 ready.'} Ask for anything — I'll open it or code it myself!`,
      engineMode: 'thinking',
    };
  }
  if (/(who\s+are\s+you|enna\s+nee|about)/i.test(lower)) {
    return {
      action: { type: 'SELECT_PART', partId: 'power' },
      reply: 'Naan ULTRON by ProjectX — un JARVIS partner. Theriyadha skill kooda code ezhudhi, un approval oda learn pannuven!',
      engineMode: 'thinking',
    };
  }
  if (/(status|update|enna\s+plan|brief)/i.test(lower)) {
    return {
      action: { type: 'UPDATE_CARD', cardId: 'briefing', patch: { isOpen: true, isMinimized: false } },
      reply: `24/7 nominal · ${learnedModules.length} learned modules · ${pendingApprovals.length} approvals waiting.`,
      engineMode: 'thinking',
    };
  }

  // Default: offer to code it as a new module!
  return {
    action: { type: 'NONE' },
    reply: `Try "show ${text.slice(0, 24)}" — theriyala na naane code ezhudhi approval ku anuppen!`,
    engineMode: 'thinking',
  };
}
