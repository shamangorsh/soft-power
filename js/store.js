// The app data in simple words: plan, workouts, levels... It sits on top of db.js
import * as db from './db.js';
import { LIBRARY, PATHS } from './exercises.js';
import { RULES, usual, pathTarget, suggestWeight, suggestReps, lightWeek, levelProgress } from './rules.js';
import { createPlan, newId, nextWorkout } from './planner.js';
import { skillItems, sameItems } from './programs.js';
import { today, dayOf, addDays, weekday } from './time.js';

const copy = x => structuredClone(x);
export const { get, list, put, remove } = db;

// ---------- settings ----------
const START = { lang: null, theme: 'auto', sound: true, vibrate: true, rules: {}, backupAt: null };
export const settings = () => ({ ...START, ...get('settings') });
// For the pictures of the new design: show a woman to a woman and a man to a man.
// Who is in the pictures: the answer from the first questions. No answer: a woman
export const people = () => (get('profile')?.sex === 'male' ? 'man' : 'woman');
export const setSettings = change => put('settings', 'settings', { ...settings(), ...change });
export const rules = () => ({ ...RULES, ...settings().rules });
export const profile = () => get('profile');

// ---------- exercises ----------
export const allExercises = () => ({ ...LIBRARY, ...Object.fromEntries(list('exercise').map(e => [e.id, e])) });
export const exercise = id => LIBRARY[id] ?? get(id) ?? db.records.get(id)?.data ?? null;
export const stepOf = id => get('steps')?.[id] ?? exercise(id)?.step ?? 1;
export const setStep = (id, kg) => put('steps', 'steps', { ...get('steps'), [id]: kg });
export const limits = () => { const p = profile() ?? {}; return { equipment: p.equipment ?? ['gym'], pain: p.pain ?? [], avoid: p.avoid ?? [], love: p.love ?? [] }; };

// ---------- levels ----------
export const levelOf = path => get('levels')?.[path]?.level ?? 0;
export const levelHistory = path => get('levels')?.[path]?.history ?? [];
export const levelsNow = () => Object.fromEntries(Object.keys(PATHS).map(p => [p, levelOf(p)]));
export function setLevel(path, level, date = today()) {
  const levels = copy(get('levels') ?? {});
  const history = levels[path]?.history ?? [];
  levels[path] = { level, history: [...history.filter(h => h.date !== date), { date, level }] };
  // A skill workout in the plan grows with the level, but only when you did not change it yourself
  const fits = plan()?.days.filter(d => d.skill === path && same(d.items, skillWorkout(path) ?? [])).map(d => d.id) ?? [];
  put('levels', 'levels', levels);
  const fresh = fits.length ? skillWorkout(path) : null;
  if (fresh) changePlan(p => { for (const d of p.days) if (fits.includes(d.id)) d.items = fresh.map(i => ({ ...i, id: newId('i') })); }, false);
}
const same = (a, b) => a.length > 0 && sameItems(a, b);

// ---------- plan ----------
export const plan = () => get('plan');
let undoList = [];
export const loadUndo = async () => { undoList = (await db.readMeta('undo')) ?? []; };
// Before 26 December 2026 the full pull-up workout had its own fixed 3-8 reps. Now it follows your numbers from Settings
export function followRules() {
  const old = i => i.path === 'pull' && i.own && i.lo === 3 && i.hi === 8;
  if (plan()?.days.some(d => d.skill === 'pull' && d.items.some(old))) changePlan(p => { for (const d of p.days) if (d.skill === 'pull') for (const i of d.items) if (old(i)) { delete i.own; Object.assign(i, pathTarget('pull', 'reps', rules())); } }, false);
}
export const canUndo = () => undoList.length > 0;
const EMPTY = { days: [], weekdays: [1, 3, 5], start: null, reasons: [] };
// Every change of the plan goes here. The old plan is kept for "Undo". Old workouts have their own copy, so they never change.
export function changePlan(change, keep = true) {
  const old = plan() ?? EMPTY, fresh = copy(old);
  change(fresh);
  if (JSON.stringify(old) === JSON.stringify(fresh)) return false;
  if (keep && plan()) { undoList = [...undoList.slice(-29), copy(old)]; db.writeMeta('undo', undoList); }
  put('plan', 'plan', fresh); return true;
}
export function undoPlan() {
  const old = undoList.pop();
  if (!old) return false;
  db.writeMeta('undo', undoList);
  put('plan', 'plan', old);
  return true;
}
export const recommended = (who = profile(), levels = levelsNow()) => createPlan(who, { rules: rules(), all: allExercises(), levels });
export function usePlan(fresh) {
  changePlan(p => Object.assign(p, { days: fresh.days, weekdays: fresh.weekdays, reasons: fresh.reasons, start: today(), edited: false }));
}
export const exerciseOf = item => exercise(item.path ? PATHS[item.path].levels[levelOf(item.path)] : item.ex);
// "as": a handstand counts minutes in free practice, but seconds in a full skill workout
export const typeOf = item => item.as ?? exerciseOf(item)?.type ?? 'reps';
// Sets, from, to for today. A path uses the rules of its level, until you change the numbers yourself
export function targetOf(item) {
  const type = typeOf(item);
  if (!item.path || item.own) return { sets: item.sets, lo: item.lo, hi: item.hi };
  const range = pathTarget(item.path, type, rules());
  return { sets: item.sets, ...range, ...(type === 'practice' && { hi: item.hi }) };
}

// ---------- workouts ----------
export const workouts = () => list('workout').sort((a, b) => (a.date === b.date ? a.start - b.start : a.date < b.date ? -1 : 1));
export const finishedWorkouts = () => workouts().filter(w => w.end);
export const openWorkout = () => workouts().find(w => !w.end) ?? null;
export const saveWorkout = w => put(w.id, 'workout', w);
export const doneDays = () => finishedWorkouts().map(w => ({ date: w.date, day: w.day, end: w.end }));
// A skill workout that is not in the plan is an extra: it does not move the plan
export const isExtra = w => String(w.day).startsWith('skill:');
export const next = () => { const p = plan(); return p ? nextWorkout(p, doneDays().filter(w => !isExtra(w)), today()) : { state: 'empty' }; };
export function lightNow() {
  const p = profile() ?? {};
  const slow = p.experience === 'new' || ['weeks', 'months', 'year'].includes(p.pause);
  return lightWeek(doneDays().map(d => d.date), today(), rules(), slow ? p.since : null);
}
const sets = item => item.log.filter(s => s.done);
// Older results of one exercise, the oldest is first. Workouts and free practice together.
export function sessions(id, { path = null, level = null } = {}) {
  const out = [];
  for (const w of workouts()) {
    if (!w.end) continue;
    for (const i of w.items) {
      if (i.ex !== id || (!sets(i).length && !i.minutes)) continue;
      out.push({ date: w.date, at: w.end, light: Boolean(w.light), form: i.form, minutes: i.minutes ?? 0, target: { sets: i.sets, lo: i.lo, hi: i.hi }, sets: sets(i) });
    }
  }
  for (const x of list('try')) if (PATHS[x.path]?.levels[x.level] === id) out.push({ date: x.date, at: x.at, light: false, form: x.form, minutes: x.minutes ?? 0, target: { sets: 3 }, sets: x.sets, alone: true });
  return out.sort((a, b) => (a.date === b.date ? a.at - b.at : a.date < b.date ? -1 : 1));
}
export const lastSession = id => sessions(id).filter(s => s.sets.length).at(-1) ?? null;
// The weight for the next workout: your new number in the plan, or the weight of the last workout. The newer one wins
export function weightNow(item) {
  if (typeOf(item) !== 'weight') return null;
  const last = lastSession(exerciseOf(item).id), mine = item.weight ?? null;
  return mine !== null && (!last || item.weightAt > last.at) ? mine : last ? usual(last.sets.filter(s => s.w !== null)) : mine;
}
export function progressOf(path, level = levelOf(path)) {
  const id = PATHS[path].levels[level];
  return levelProgress(path, level, sessions(id), exercise(id).type, rules());
}

// One exercise of a workout: a copy of the plan for today, with last results and a suggestion
export function makeItem(source, light = null) {
  const e = exerciseOf(source), target = targetOf(source), type = typeOf(source);
  const past = sessions(e.id).filter(s => s.sets.length), last = past.at(-1) ?? null;
  const count = type === 'practice' ? 0 : light ? Math.min(2, target.sets) : target.sets;
  const item = {
    id: newId('i'), ex: e.id, name: e.own ? e.name : null, path: source.path ?? null, type, side: Boolean(e.side),
    sets: count, lo: target.lo, hi: target.hi, rest: source.rest ?? 90, minutes: 0,
    last: last ? { date: last.date, sets: last.sets.map(({ w = null, r = null, s = null }) => ({ w, r, s })) } : null,
  };
  // Numbers that you changed in the plan after the last workout win
  const mine = source.weight !== undefined && source.weight !== null && (!last || source.weightAt > last.at) ? source.weight : null;
  item.tip = e.type === 'weight' ? suggestWeight({ sessions: past, target, step: stepOf(e.id), rules: rules(), light }) : suggestReps({ sessions: past, target, rules: rules() });
  if (mine !== null && item.tip.kind === 'test') item.tip = { kind: 'plan', weight: mine };
  item.log = Array.from({ length: count }, (_, n) => {
    const old = last?.sets[n] ?? last?.sets.at(-1);
    return {
      w: e.type !== 'weight' ? null : mine ?? (light && item.tip.kind === 'light' ? item.tip.weight : old?.w ?? null),
      r: type === 'hold' ? null : Math.max(1, Math.min(old?.r ?? target.lo, 99)), s: null, done: false,
    };
  });
  return item;
}
export const startWorkout = (index, lightInfo = null) => begin(plan().days[index], lightInfo);
// ---------- full workouts for one skill ----------
export const skillWorkout = path => skillItems(path, levelOf(path), limits(), { rules: rules(), all: allExercises() });
export const startSkill = path => begin({ id: `skill:${path}`, name: `skill:${path}`, skill: path, items: skillWorkout(path) });
export const skillDone = path => { // this week, from Monday
  const from = addDays(today(), -((weekday(today()) + 6) % 7));
  return finishedWorkouts().filter(w => w.skill === path && w.date >= from).length;
};
function begin(day, lightInfo = null) {
  const w = {
    id: newId('w'), date: today(), start: Date.now(), end: null, day: day.id, name: day.name, skill: day.skill ?? null, light: Boolean(lightInfo), warm: false, pos: -1,
    items: day.items.filter(i => exerciseOf(i)).map(i => makeItem(i, lightInfo)),
  };
  saveWorkout(w);
  return w;
}
export const muscleEntries = (from, to) => finishedWorkouts().filter(w => w.date >= from && w.date <= to)
  .flatMap(w => w.items.map(i => ({ exercise: exercise(i.ex), sets: sets(i).length })));

// ---------- backup reminder ----------
export function backupDue() {
  const first = finishedWorkouts()[0]?.date;
  if (!first) return false;
  const from = settings().backupAt ? dayOf(settings().backupAt) : first;
  return (Date.parse(today()) - Date.parse(from)) / 86400000 >= 14;
}
