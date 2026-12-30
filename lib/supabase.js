// ============================================================================
// ULTRON by ProjectX / P003 — Supabase Mumbai Persistent Client & Data Layer
// ----------------------------------------------------------------------------
// Project:  P003 (Mumbai) — https://qigkmvwehyvwzkqvwyyt.supabase.co
// Users:    Invite-only Owner (manovamano444@gmail.com) + Partner (santhiyaroser@gmail.com)
// Tables:   profiles, projects, project_members, tasks, conversations,
//           messages, memories, ai_usage, approvals, activity_log, comments, leads
//
// SECURITY: Uses PUBLIC VITE_SUPABASE_ANON_KEY ONLY (protected by RLS).
//           NEVER place SUPABASE_SERVICE_ROLE_KEY in frontend code or Git!
// ============================================================================

import { createClient } from '@supabase/supabase-js';

export const DEFAULT_SUPABASE_URL = 'https://qigkmvwehyvwzkqvwyyt.supabase.co';
const RUNTIME_ANON_KEY_STORAGE = 'ultron_p003_public_anon_key';

export const INVITE_ONLY_USERS = [
  'manovamano444@gmail.com',
  'santhiyaroser@gmail.com',
];

export function getSupabaseConfig() {
  const url = import.meta.env.VITE_SUPABASE_URL || DEFAULT_SUPABASE_URL;
  let anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';
  if (!anonKey) {
    try {
      anonKey = localStorage.getItem(RUNTIME_ANON_KEY_STORAGE) || '';
    } catch {
      anonKey = '';
    }
  }
  return { url: url.trim(), anonKey: anonKey.trim(), configured: Boolean(url && anonKey) };
}

export function saveRuntimeAnonKey(anonKey) {
  try {
    const clean = (anonKey || '').trim();
    if (clean) localStorage.setItem(RUNTIME_ANON_KEY_STORAGE, clean);
    else localStorage.removeItem(RUNTIME_ANON_KEY_STORAGE);
  } catch {
    // ignore storage errors
  }
  // Reset client singleton so next call uses updated key
  clientInstance = null;
  clientKeyUsed = '';
}

let clientInstance = null;
let clientKeyUsed = '';

export function getSupabaseClient() {
  const { url, anonKey, configured } = getSupabaseConfig();
  if (!configured) return null;
  const sig = `${url}|${anonKey}`;
  if (clientInstance && clientKeyUsed === sig) return clientInstance;

  clientInstance = createClient(url, anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });
  clientKeyUsed = sig;
  return clientInstance;
}

export async function signInInviteOnly(email, password) {
  const supabase = getSupabaseClient();
  if (!supabase) {
    throw new Error('Add your public VITE_SUPABASE_ANON_KEY first.');
  }
  const cleanEmail = email.trim().toLowerCase();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: cleanEmail,
    password,
  });
  if (error) throw error;
  return data;
}

export async function signOutUser() {
  const supabase = getSupabaseClient();
  if (!supabase) return;
  await supabase.auth.signOut();
}

export async function getActiveSession() {
  const supabase = getSupabaseClient();
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data?.session || null;
}

// Format IST timestamp helper
function fmtTime(iso) {
  if (!iso) return 'Live';
  try {
    return (
      new Intl.DateTimeFormat('en-IN', {
        timeZone: 'Asia/Kolkata',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }).format(new Date(iso)) + ' IST'
    );
  } catch {
    return 'IST';
  }
}

/**
 * Loads real P003 workspace data (projects, active conversation, messages,
 * memories, briefing comments, tasks, leads, approvals, activity_log)
 * using the signed-in user's RLS session.
 */
export async function loadP003Workspace(session) {
  const supabase = getSupabaseClient();
  if (!supabase || !session?.user) return null;

  const userId = session.user.id;
  const out = {
    projectId: null,
    conversationId: null,
    projects: null,
    messages: null,
    memories: null,
    briefingBullets: null,
    tasks: null,
    leads: null,
    approvals: null,
    activity: null,
  };

  // 1. Projects (common across all ProjectX ventures)
  try {
    let { data: projRows } = await supabase
      .from('projects')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(12);

    if (!projRows || projRows.length === 0) {
      const { data: created } = await supabase
        .from('projects')
        .insert({ name: 'ProjectX Core', owner_id: userId })
        .select('*')
        .single();
      projRows = created ? [created] : [];
    }

    if (projRows.length > 0) {
      out.projectId = projRows[0].id;
      out.projects = projRows.map((p) => ({
        id: p.id,
        name: p.name || p.title || 'Project',
        meta: p.status || p.description || 'Active project',
        progress: typeof p.progress === 'number' ? p.progress : 60,
        stages: [
          { label: 'Plan', state: 'Live', dot: 'green' },
          { label: 'Build', state: p.status || 'Active', dot: 'orange' },
          { label: 'Ship', state: 'Approval', dot: 'blue' },
        ],
      }));
    }
  } catch {
    // keep graceful fallback
  }

  // 2. Active conversation bound to project_id (required by POST /api/chat!)
  if (out.projectId) {
    try {
      let { data: convRows } = await supabase
        .from('conversations')
        .select('*')
        .eq('project_id', out.projectId)
        .order('created_at', { ascending: false })
        .limit(1);

      if (!convRows || convRows.length === 0) {
        const { data: created } = await supabase
          .from('conversations')
          .insert({
            project_id: out.projectId,
            title: 'ULTRON Main Thread',
            created_by: userId,
          })
          .select('*')
          .single();
        convRows = created ? [created] : [];
      }

      if (convRows.length > 0) {
        out.conversationId = convRows[0].id;
        const { data: msgRows } = await supabase
          .from('messages')
          .select('*')
          .eq('conversation_id', out.conversationId)
          .order('created_at', { ascending: false })
          .limit(500);

        if (Array.isArray(msgRows) && msgRows.length > 0) {
          out.messages = [...msgRows].reverse().map((m) => ({
            id: m.id,
            role: m.sender === 'jarvis' ? 'ultron' : 'user', ts: m.created_at,
            time: fmtTime(m.created_at),
            text: m.content || m.message || m.text || '',
          }));
        }
      }
    } catch {
      // ignore RLS mismatch cleanly
    }
  }

  // 3. Parallel fetch: memories, comments (briefing), tasks, leads, approvals, activity_log
  const [memRes, cmtRes, tskRes, ldRes, aprRes, actRes] = await Promise.allSettled([
    supabase.from('memories').select('*').order('created_at', { ascending: false }).limit(20),
    supabase.from('comments').select('*').order('created_at', { ascending: false }).limit(8),
    supabase.from('tasks').select('*').order('created_at', { ascending: false }).limit(30),
    supabase.from('leads').select('*').order('created_at', { ascending: false }).limit(30),
    supabase.from('approvals').select('*').order('created_at', { ascending: false }).limit(30),
    supabase.from('activity_log').select('*').order('created_at', { ascending: false }).limit(20),
  ]);

  if (memRes.status === 'fulfilled' && Array.isArray(memRes.value.data)) {
    out.memories = memRes.value.data.map((m) => m.content || m.memory || m.value || JSON.stringify(m));
  }

  if (cmtRes.status === 'fulfilled' && Array.isArray(cmtRes.value.data) && cmtRes.value.data.length > 0) {
    out.briefingBullets = cmtRes.value.data
      .map((c) => c.content || c.body || c.comment || '')
      .filter(Boolean);
  }

  if (tskRes.status === 'fulfilled' && Array.isArray(tskRes.value.data)) {
    out.tasks = tskRes.value.data.map((t) => ({
      id: t.id,
      title: t.title || t.name || 'Untitled task',
      due: t.due_date ? fmtTime(t.due_date) : (t.priority || t.status || 'Open'),
      tagType: t.status === 'done' || t.status === 'completed' ? 'green' : 'orange',
      project: 'P003',
      done: t.status === 'done' || t.status === 'completed' || Boolean(t.completed),
    }));
  }

  if (ldRes.status === 'fulfilled' && Array.isArray(ldRes.value.data)) {
    out.leads = ldRes.value.data.map((l) => {
      const name = l.name || l.company || l.title || 'Lead';
      return {
        id: l.id,
        initials: name.slice(0, 1).toUpperCase(),
        name,
        meta: [l.company, l.city, l.source, l.status].filter(Boolean).join(' • ') || 'Supabase lead',
        score: l.score || 80,
        status: l.status === 'hot' ? 'green' : l.status === 'warm' ? 'orange' : 'blue',
      };
    });
  }

  if (aprRes.status === 'fulfilled' && Array.isArray(aprRes.value.data)) {
    out.approvals = aprRes.value.data.map((a) => {
      const heading = a.title || a.action_type || a.summary || 'Pending Approval';
      return {
        id: a.id,
        title: heading,
        shortHeading: heading.slice(0, 38),
        subtitle: a.description || a.channel || 'Awaiting Manova OK',
        type: a.action_type || a.type || 'post',
        channel: a.channel || 'External Lock',
        risk: a.risk_level || 'Approval Required',
        project: 'P003',
        createdAt: fmtTime(a.created_at),
        status: a.status || 'pending',
        draft: typeof a.payload === 'string' ? a.payload : JSON.stringify(a.payload || a.draft || heading, null, 2),
      };
    });
  }

  if (actRes.status === 'fulfilled' && Array.isArray(actRes.value.data)) {
    out.activity = actRes.value.data.map((a) => ({
      id: a.id,
      time: fmtTime(a.created_at),
      text: a.summary || a.action || a.message || a.event_type || 'Activity',
      tone: a.level === 'error' ? 'orange' : a.level === 'success' ? 'green' : 'blue',
    }));
  }

  return out;
}

export async function createSupabaseTask(title, projectId) {
  const supabase = getSupabaseClient();
  if (!supabase || !projectId) return null;
  const { data } = await supabase
    .from('tasks')
    .insert({ title, project_id: projectId, status: 'todo' })
    .select('*')
    .single();
  return data || null;
}

export async function updateSupabaseTaskDone(taskId, done) {
  const supabase = getSupabaseClient();
  if (!supabase) return null;
  const { data } = await supabase
    .from('tasks')
    .update({ status: done ? 'done' : 'todo' })
    .eq('id', taskId)
    .select('*')
    .single();
  return data || null;
}

export async function createSupabaseLead(name, projectId) {
  const supabase = getSupabaseClient();
  if (!supabase || !projectId) return null;
  const { data } = await supabase
    .from('leads')
    .insert({ name, project_id: projectId, status: 'warm' })
    .select('*')
    .single();
  return data || null;
}

export async function updateSupabaseApproval(approvalId, decision) {
  const supabase = getSupabaseClient();
  if (!supabase) return null;
  const { data } = await supabase
    .from('approvals')
    .update({ status: decision })
    .eq('id', approvalId)
    .select('*')
    .single();
  return data || null;
}
