// The backup file: everything in one JSON file. checkBackup never trusts the file.
import { isDay } from './time.js';

export const APP = 'soft-power';
const object = x => x !== null && typeof x === 'object' && !Array.isArray(x);
const arr = Array.isArray;
const num = x => x === null || x === undefined || (typeof x === 'number' && Number.isFinite(x));
const text = x => x === undefined || x === null || typeof x === 'string';
const setOk = s => object(s) && num(s.w) && num(s.r) && num(s.s);
const itemOk = i => object(i) && typeof i.id === 'string' && (typeof i.ex === 'string' || typeof i.path === 'string') && ['sets', 'lo', 'hi', 'rest', 'weight'].every(k => num(i[k]));
const CHECK = {
  settings: object, profile: object, levels: object, steps: object,
  plan: d => arr(d.days) && arr(d.weekdays) && d.days.every(x => object(x) && text(x.name) && arr(x.items) && x.items.every(itemOk)),
  exercise: d => typeof d.id === 'string' && typeof d.name === 'string' && ['main', 'help', 'eq', 'care'].every(k => arr(d[k])) && ['weight', 'reps', 'hold'].includes(d.type),
  workout: d => isDay(d.date) && num(d.start) && num(d.end) && arr(d.items) && d.items.every(i => object(i) && typeof i.ex === 'string' && arr(i.log) && i.log.every(setOk) && text(i.note)),
  try: d => isDay(d.date) && typeof d.path === 'string' && num(d.level) && arr(d.sets) && d.sets.every(setOk) && num(d.minutes),
  weight: d => isDay(d.date) && typeof d.value === 'number' && Number.isFinite(d.value),
  check: d => isDay(d.date) && Object.entries(d).every(([k, v]) => k === 'date' || k === 'id' || (k === 'parts' ? object(v) && Object.values(v).every(p => object(p) && num(p.muscle) && num(p.fat)) : num(v))),
  tape: d => isDay(d.date) && Object.entries(d).every(([k, v]) => k === 'date' || k === 'id' || num(v)),
};
export const KINDS = Object.keys(CHECK);
export const goodRecord = r => object(r) && typeof r.id === 'string' && r.id.length < 80 && Number.isFinite(r.at) && KINDS.includes(r.kind)
  && (r.gone === true || (object(r.data) && CHECK[r.kind](r.data)));

export const makeBackup = (records, photos = [], now = Date.now()) => JSON.stringify({
  app: APP, version: 1, savedAt: now,
  records: records.filter(r => !r.gone).map(({ id, kind, at, data }) => ({ id, kind, at, data })), photos,
});

// Returns { records, photos, bad } or throws when it is not our file
export function checkBackup(content) {
  const file = JSON.parse(content);
  if (!object(file) || file.app !== APP || !arr(file.records)) throw new Error('not a backup');
  const records = file.records.filter(r => goodRecord(r) && !r.gone);
  const photos = (arr(file.photos) ? file.photos : []).filter(p => object(p) && typeof p.id === 'string' && isDay(p.date) && typeof p.data === 'string' && /^data:image\/(jpeg|png|webp);base64,/.test(p.data));
  if (file.records.length && !records.length) throw new Error('nothing to read');
  return { records, photos, savedAt: file.savedAt, bad: file.records.length - records.length };
}

// What must be written so that this device has exactly the data of the file.
// Things that are not in the file are marked as deleted, so sync does not bring them back.
export function replaceAll(current, fresh, now = Date.now()) {
  const ids = new Set(fresh.map(r => r.id));
  return [
    ...[...current.values()].filter(r => !ids.has(r.id) && !r.gone).map(r => ({ id: r.id, kind: r.kind, at: Math.max(now, r.at + 1), data: null, gone: true, dirty: 1 })),
    ...fresh.map(r => ({ id: r.id, kind: r.kind, data: r.data, at: Math.max(now, (current.get(r.id)?.at ?? 0) + 1), dirty: 1 })),
  ];
}
