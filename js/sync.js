// Optional account and sync (Supabase). Each record travels alone, and the newer copy wins.
// Photos never leave the device.
import { SUPABASE_URL, SUPABASE_KEY } from './config.js';
import { records, hooks, putAll, readMeta, writeMeta, deleteAll } from './db.js';
import { goodRecord } from './backup.js';

export const ready = Boolean(SUPABASE_URL && SUPABASE_KEY);
const TABLE = '/rest/v1/soft_power';
let session = null; // { email, userId, access, refresh, expires, cursor, syncedAt, problem }
let redraw = () => {};
const remember = () => writeMeta('session', session ?? undefined);
export const account = () => session;

const CODES = { invalid_credentials: 'errLogin', user_already_exists: 'errExists', email_exists: 'errExists', weak_password: 'errWeak', email_address_invalid: 'errEmail', validation_failed: 'errEmail',
  over_request_rate_limit: 'errMany', over_email_send_rate_limit: 'errMany', signup_disabled: 'errClosed', PGRST205: 'errNotReady', '42P01': 'errNotReady' };
async function call(path, { method = 'GET', body, token, headers } = {}) {
  let answer;
  try {
    answer = await fetch(SUPABASE_URL + path, { method, body: body && JSON.stringify(body), headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }), ...headers } });
  } catch { throw Object.assign(new Error('errOffline'), { offline: true }); }
  const text = await answer.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { /* not JSON */ }
  if (!answer.ok) throw Object.assign(new Error(CODES[data?.error_code ?? data?.code] ?? 'errOther'), { status: answer.status });
  return data;
}
const makeSession = (data, email) => ({ email, userId: data.user.id, access: data.access_token, refresh: data.refresh_token, expires: Date.now() + data.expires_in * 1000, cursor: null, syncedAt: null, problem: null });
async function token() {
  if (session.expires - 60000 > Date.now()) return session.access;
  try {
    const data = await call('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: session.refresh } });
    Object.assign(session, { access: data.access_token, refresh: data.refresh_token, expires: Date.now() + data.expires_in * 1000 });
    await remember();
    return session.access;
  } catch (error) {
    if (!error.offline && error.status < 500) { session = null; await remember(); }
    throw error;
  }
}

async function pull(key, cursor) {
  const rows = [];
  // 10 seconds earlier than the last time, so nothing is missed. Getting a row two times is fine.
  const since = cursor ? `&synced_at=gt.${encodeURIComponent(new Date(Date.parse(cursor) - 10000).toISOString())}` : '';
  for (let from = 0; ; from += 1000) {
    const part = await call(`${TABLE}?select=id,kind,at,gone,data,synced_at${since}&order=synced_at.asc,id.asc&limit=1000&offset=${from}`, { token: key });
    rows.push(...part);
    if (part.length < 1000) return rows;
  }
}
async function push(key) {
  const mine = [...records.values()].filter(r => r.dirty);
  for (let i = 0; i < mine.length; i += 200) {
    const part = mine.slice(i, i + 200);
    await call(`${TABLE}?on_conflict=user_id,id`, { method: 'POST', token: key, headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: part.map(r => ({ user_id: session.userId, id: r.id, kind: r.kind, at: r.at, gone: Boolean(r.gone), data: r.gone ? null : r.data })) });
    // Clean only if nothing changed while it was on the way
    await putAll(part.filter(r => records.get(r.id) === r).map(({ dirty, ...r }) => r));
  }
}
const clean = r => ({ id: r.id, kind: r.kind, at: Number(r.at), data: r.gone ? null : r.data, ...(r.gone && { gone: true }) });
export const newer = (rows, now) => rows.map(clean).filter(r => goodRecord(r) && r.at > (now.get(r.id)?.at ?? -1));

let busy = null, again = false, timer;
export function sync() {
  if (!ready || !session) return Promise.resolve(false);
  if (busy) { again = true; return busy; }
  busy = (async () => {
    try {
      const key = await token(), rows = await pull(key, session.cursor), fresh = newer(rows, records);
      if (fresh.length) await putAll(fresh);
      await push(key);
      Object.assign(session, { cursor: rows.at(-1)?.synced_at ?? session.cursor, syncedAt: Date.now(), problem: null });
      await remember();
      if (fresh.length) redraw();
      return true;
    } catch (error) {
      console.warn('Sync did not work:', error.message);
      if (session) { session.problem = error.message; await remember(); }
      return false;
    } finally { busy = null; if (again) { again = false; later(); } }
  })();
  return busy;
}
const later = () => { clearTimeout(timer); timer = setTimeout(sync, 2500); };
export async function startSync(draw) {
  // New data can arrive while a window is open or while you type: then the screen waits
  redraw = () => { if (!document.querySelector('dialog[open]') && !document.activeElement?.matches('input, textarea')) draw(); };
  if (!ready) return;
  session = (await readMeta('session')) ?? null;
  hooks.saved = () => { if (session) later(); };
  addEventListener('online', sync);
  document.addEventListener('visibilitychange', () => { if (session) sync(); });
  if (session) sync();
}

// choose(kind) asks the person: 'both' = data here and in the account -> 'account' | 'device' | null
//                               'other' = the data here belongs to another account -> true | false
export async function logIn(email, password, isNew, choose) {
  try {
    const data = await call(isNew ? '/auth/v1/signup' : '/auth/v1/token?grant_type=password', { method: 'POST', body: { email, password } });
    if (!data?.access_token) return { confirm: true };
    const next = makeSession(data, email), owner = await readMeta('owner');
    const rows = await pull(next.access, null);
    if (owner && owner !== next.userId && records.size) {
      if (!await choose('other')) return {};
      await deleteAll();
    } else if (rows.some(r => !r.gone) && records.has('plan')) {
      const keep = await choose('both');
      if (!keep) return {};
      const there = new Map(rows.map(r => [r.id, r]));
      await putAll([...records.values()].filter(r => there.has(r.id)).map(r => (keep === 'device'
        ? { ...r, at: Math.max(Date.now(), Number(there.get(r.id).at) + 1), dirty: 1 } : { ...r, at: 0, dirty: undefined })));
    }
    const known = new Set(rows.map(r => r.id));
    await putAll([...records.values()].filter(r => !known.has(r.id)).map(r => ({ ...r, dirty: 1 })));
    session = next;
    await writeMeta('owner', next.userId); await remember();
    const good = await sync();
    return good ? { ok: true } : { ok: true, error: session?.problem };
  } catch (error) { return { error: error.message }; }
}
export async function logOut() {
  clearTimeout(timer);
  const key = session?.access;
  session = null; await remember();
  if (key) call('/auth/v1/logout?scope=local', { method: 'POST', token: key }).catch(() => {});
}
// Removes the copy in the account. The data on this device stays.
export async function deleteOnline() {
  try {
    await call(`${TABLE}?user_id=eq.${session.userId}`, { method: 'DELETE', token: await token() });
    await logOut();
    return {};
  } catch (error) { return { error: error.message }; }
}
