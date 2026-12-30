// ============================================================================
// ULTRON by ProjectX — Demo Data Store (24/7 Living JARVIS Partner)
// ----------------------------------------------------------------------------
// All office 9–6 concepts removed. Built for Manova & Partner across ALL
// projects — 24/7 thinking, memory, trading watch, research & safe approvals.
//
// INTEGRATION: Replace initial arrays with live Supabase Mumbai queries:
//   URL: https://qigkmvwehyvwzkqvwyyt.supabase.co
//   Tables: profiles, projects, project_members, tasks, conversations,
//           messages, memories, ai_usage, approvals, activity_log, comments, leads
//
// HARD SAFETY LOCK: Zero auto-send. External actions ALWAYS await Manova OK.
// ============================================================================

export const PROJECTX_META = {
  brand: 'ULTRON',
  org: 'ProjectX',
  owner: 'Manova',
  partner: 'Partner',
  timezone: 'Asia/Kolkata',
  modeLabel: '24/7 Living Core',
  autonomousSchedule: ['09:30 IST', '13:00 IST', '17:30 IST'],
  // INTEGRATION: Potential typo flagged from PDF ("workflowpr.online" vs "workflowpro.online") — verify live DNS
  workflowProUrl: 'https://workflowpr.online',
  backendBaseUrl: 'https://jarvis-backend-wiod.onrender.com',
  supabaseUrl: 'https://qigkmvwehyvwzkqvwyyt.supabase.co',
  liveFrontendUrl: 'https://jarvis-p003.pages.dev',
  stackCost: '₹0 Free Stack',
};

export const INITIAL_APPROVALS = [
  {
    id: 'apr-1',
    title: 'Budget Approval — ₹45,000 Meta Ads',
    shortHeading: 'Meta Ads — ₹45,000',
    subtitle: 'Growth spend • ProjectX Launch',
    type: 'spend',
    channel: 'Meta Ads Manager (Draft)',
    risk: 'High • External Spend',
    project: 'Workflow Pro',
    createdAt: '10:09 IST',
    status: 'pending',
    draft: `Campaign: ProjectX Growth — India Founders Test
Total Cap: ₹45,000 / 14 days (₹3,214/day)
Audience: Founders, Builders, Ops Leads (Chennai, Bengaluru, Hyderabad, Mumbai)
Goal: Live demos & early signups

ULTRON Note: Manova, last week CPC ₹18 ku down achu. Ready ah irukku — aana un OK illama oru rupee kooda spend aagadhu.`,
  },
  {
    id: 'apr-2',
    title: 'Email Campaign — Q2 Outreach (1,240 contacts)',
    shortHeading: 'Email Campaign — Q2 Outreach',
    subtitle: '1,240 verified leads • Locked draft',
    type: 'email',
    channel: 'Outbound Email (Locked Draft)',
    risk: 'Medium • External Send',
    project: 'ProjectX Growth',
    createdAt: '09:45 IST',
    status: 'pending',
    draft: `Subject: Automating manual follow-ups inside your team

Hi {{first_name}},

Quick note from ProjectX — we're helping teams cut repetitive ops & lead tracking by 60% using AI workflows built for speed.

Want a 10-min live walkthrough this week?

Best,
Manova • ProjectX`,
  },
  {
    id: 'apr-3',
    title: 'LinkedIn Post — Building ULTRON with ₹0 Stack',
    shortHeading: 'LinkedIn Post — ₹0 AI Partner',
    subtitle: 'Founder build-in-public draft',
    type: 'post',
    channel: 'LinkedIn (Draft Only)',
    risk: 'Low • Public Post',
    project: 'ULTRON Core',
    createdAt: '09:20 IST',
    status: 'pending',
    draft: `Most AI apps are just chat boxes waiting for prompts.

We're building ULTRON by ProjectX — a living JARVIS-like AI partner with a 3D interactive engine anatomy, long-term memory, live workspace control, and hard approval locks.

Built on a ₹0 stack:
→ React + Vite on Cloudflare Pages
→ FastAPI on Render Free
→ Supabase Postgres + RLS (Mumbai)
→ Groq primary + Gemini fallback + Tavily research

Zero auto-send. Zero surprises. Just pure leverage.

#ProjectX #BuildInPublic #AI`,
  },
  {
    id: 'apr-4',
    title: 'New Worker — Sales Researcher (7-Day Trial)',
    shortHeading: 'New Worker — Sales Researcher',
    subtitle: 'Autonomous web scout • Safe read-only',
    type: 'worker',
    channel: 'Internal Autonomous Worker',
    risk: 'Low • Read-only Research',
    project: 'All Projects',
    createdAt: '08:58 IST',
    status: 'pending',
    draft: `Worker Role: Research & Lead Scout (All ProjectX ventures)
Allowed Tools: web_research, save_lead, draft_for_approval
Blocked Actions: NO external send, NO payments, NO system folders.

Target: 15 qualified leads/day across India SaaS, AI & agencies.`,
  },
];

export const INITIAL_TASKS = [
  { id: 'tsk-1', title: 'Review Q2 pipeline', due: 'Today', tagType: 'orange', project: 'All Projects', done: true },
  { id: 'tsk-2', title: 'Verify Workflow Pro domain link', due: 'Today', tagType: 'orange', project: 'Workflow Pro', done: false },
  { id: 'tsk-3', title: 'Track BTC / NIFTY breakout alert', due: 'Live', tagType: 'green', project: 'Trading', done: false },
  { id: 'tsk-4', title: 'Sync partner invite on Supabase', due: 'Fri', tagType: 'blue', project: 'ULTRON Core', done: false },
];

export const INITIAL_LEADS = [
  { id: 'ld-1', initials: 'N', name: 'Northwind Ops', meta: 'SaaS • Bengaluru • 120 emp', score: 94, status: 'green' },
  { id: 'ld-2', initials: 'Z', name: 'Zenith Logistics', meta: 'Supply Chain • Chennai', score: 89, status: 'green' },
  { id: 'ld-3', initials: 'L', name: 'Lumen Labs', meta: 'AI Startup • Hyderabad', score: 82, status: 'orange' },
  { id: 'ld-4', initials: 'V', name: 'Vertex Fintech', meta: 'Fintech • Mumbai', score: 74, status: 'blue' },
  { id: 'ld-5', initials: 'K', name: 'Koda Commerce', meta: 'D2C • Coimbatore', score: 65, status: 'muted' },
];

export const INITIAL_PROJECTS = [
  {
    id: 'prj-1',
    name: 'ULTRON Core OS',
    meta: '3D Engine Anatomy • Live HUD',
    progress: 86,
    stages: [
      { label: '3D Core', state: 'Live', dot: 'green' },
      { label: 'Voice', state: 'Active', dot: 'green' },
      { label: 'Supabase', state: 'Wire Next', dot: 'blue' },
    ],
  },
  {
    id: 'prj-2',
    name: 'Workflow Pro',
    meta: '12 active • 3 due this week',
    progress: 68,
    stages: [
      { label: 'Research', state: 'Done', dot: 'green' },
      { label: 'Draft', state: 'In Progress', dot: 'orange' },
      { label: 'Launch', state: 'Pending', dot: 'muted' },
    ],
  },
  {
    id: 'prj-3',
    name: 'Trading Desk',
    meta: 'BTC / ETH / NIFTY / GOLD watch',
    progress: 52,
    stages: [
      { label: 'Chart', state: 'Live', dot: 'green' },
      { label: 'Alerts', state: 'Queued', dot: 'orange' },
      { label: 'API Feed', state: 'Ready', dot: 'blue' },
    ],
  },
];

export const INITIAL_WORKERS = [
  { id: 'wk-1', name: 'Research', role: 'Tavily web research', status: 'Active', tone: 'green', initials: 'RS', note: 'Scanning live signals' },
  { id: 'wk-2', name: 'Sales', role: 'Lead scoring & drafts', status: 'Active', tone: 'green', initials: 'SL', note: '5 hot accounts queued' },
  { id: 'wk-3', name: 'Markets', role: 'Chart & price watch', status: 'Working', tone: 'orange', initials: 'MK', note: 'Watching BTC & NIFTY' },
  { id: 'wk-4', name: 'Systems', role: 'Health & Supabase shield', status: 'Idle', tone: 'muted', initials: 'SY', note: 'All limits nominal' },
];

export const INITIAL_BRIEFING = {
  slot: 'Live Brief',
  bullets: [
    'All ProjectX systems nominal — 24/7 living core ready.',
    '4 approvals waiting — nothing sent without Manova OK.',
    '2 high-intent leads replied in the last hour.',
    'Tap any glowing part of the 3D engine to inspect my anatomy.',
  ],
  tomorrowPlan: [
    '09:30 IST — Follow up Northwind & Zenith draft messages',
    '13:00 IST — Run Tavily scan for 10 new high-value leads',
    '16:00 IST — Review Workflow Pro domain & Supabase RLS',
    '17:30 IST — Wrap daily Tanglish intel briefing',
  ],
};

export const INITIAL_ACTIVITY = [
  { id: 'act-1', time: 'Live', text: '3D Engine Anatomy initialized (8 nodes)', tone: 'orange' },
  { id: 'act-2', time: '10:21 IST', text: 'Lead imported — Northwind Ops ↑', tone: 'green' },
  { id: 'act-3', time: '10:18 IST', text: 'Task completed — Q2 pipeline review', tone: 'blue' },
  { id: 'act-4', time: '10:09 IST', text: 'Approval queued — Meta Ads ₹45,000', tone: 'orange' },
];

export const INITIAL_MEMORIES = [
  'Manova wants a true 24/7 JARVIS partner across ALL projects — no office filler.',
  'Screen starts clean with ONLY the 3D engine. Show cards only when asked!',
  'External actions (email/post/spend/deploy) ALWAYS need Manova approval.',
  'ProjectX runs on a ₹0 free stack: Cloudflare + Render + Supabase Mumbai.',
];

export const INITIAL_MESSAGES = [
  {
    id: 'msg-1',
    role: 'ultron',
    time: 'Live',
    text: 'Vanakkam Manova. Clean 3D engine ready. Ask anything — "open tasks in left top" or touch my brain/memory.',
  },
];

export const CUSTOM_CARD_PRESETS = {
  sales: {
    title: 'Sales Desk',
    badge: 'Live',
    kpis: [
      { label: 'Hot Leads', val: '05', accent: true },
      { label: 'Pipeline', val: '₹8.4L', accent: false },
    ],
    bars: [3, 5, 4, 6, 5, 7, 4],
    items: [
      'Northwind Ops — Demo requested (Score 94)',
      'Zenith Logistics — Intro email drafted',
      'Lumen Labs — Follow-up queued',
    ],
    note: 'External outreach stays locked inside Approvals.',
  },
  marketing: {
    title: 'Marketing',
    badge: 'Draft',
    kpis: [
      { label: 'Queued Posts', val: '03', accent: true },
      { label: 'Ad Cap', val: '₹45K', accent: false },
    ],
    bars: [2, 4, 3, 5, 6, 4, 7],
    items: [
      'LinkedIn: ₹0 Stack build-in-public draft',
      'Meta Ads: India Founders test (Pending OK)',
      'Landing copy tweak: faster demo CTA',
    ],
    note: 'Ready to post only after Manova approval.',
  },
  research: {
    title: 'Research',
    badge: 'Tavily',
    kpis: [
      { label: 'Sources', val: '18', accent: false },
      { label: 'Insights', val: '06', accent: true },
    ],
    bars: [4, 3, 6, 5, 4, 7, 6],
    items: [
      'Indian AI & ops teams prioritize fast voice-first assistants',
      'High-demand workflow tools range ₹1,999–₹4,999 / team / mo',
      'Strongest conversion channel: warm founder demos',
    ],
    note: 'INTEGRATION: Connects to backend web_research tool.',
  },
  memory: {
    title: 'ULTRON Memory',
    badge: 'Soul',
    kpis: [
      { label: 'Facts', val: '04', accent: true },
      { label: 'Recall', val: '98%', accent: false },
    ],
    bars: [6, 7, 5, 7, 6, 7, 7],
    items: INITIAL_MEMORIES,
    note: 'INTEGRATION: Persisted in Supabase `memories` table.',
  },
  tomorrow: {
    title: 'Next Plan',
    badge: 'IST',
    kpis: [
      { label: 'Blocks', val: '04', accent: true },
      { label: 'Auto Run', val: '3×/day', accent: false },
    ],
    bars: [3, 4, 6, 5, 7, 5, 4],
    items: INITIAL_BRIEFING.tomorrowPlan,
    note: 'Runs across all ProjectX ventures (24/7 partner).',
  },
};
