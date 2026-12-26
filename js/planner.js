// Makes the individual plan, counts the time, and finds the next workout. No screens here.
import { LIBRARY, PATHS, MUSCLES, MAJOR, usable, alternatives, half } from './exercises.js';
import { RULES, pathTarget, startLevel, muscleSets } from './rules.js';
import { addDays, weekday } from './time.js';

export const newId = (start = 'x') => `${start}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

// name | sets | from | to | rest | importance (1 = most important, cut last)
const T = {
  hand10: ['path:handstand', 1, 5, 10, 0, 2], hand5: ['path:handstand', 1, 5, 5, 0, 2],
  pull: ['path:pull', 3, 5, 8, 120, 1], push: ['path:push', 3, 5, 8, 90, 2], lsit: ['path:lsit', 3, 10, 30, 60, 3],
  squat: ['squat', 3, 6, 10, 120, 1], press: ['db-bench', 3, 6, 10, 120, 1], rdl: ['rdl', 3, 8, 10, 120, 2],
  thrust: ['hip-thrust', 3, 8, 12, 90, 1], down: ['lat-pulldown', 3, 8, 12, 90, 2], over: ['overhead-press', 3, 6, 10, 120, 1],
  split: ['split-squat', 3, 8, 10, 60, 3], row: ['seated-row', 3, 8, 12, 90, 3], side: ['side-plank', 2, 20, 40, 45, 5],
  legpress: ['leg-press', 3, 8, 12, 120, 1], curl: ['leg-curl', 3, 10, 12, 75, 3], onerow: ['db-row', 3, 8, 12, 60, 3], raise: ['lateral-raise', 2, 10, 15, 60, 5],
  calf: ['calf-raise', 2, 10, 15, 60, 5], oneleg: ['single-leg-rdl', 3, 8, 10, 60, 3], step: ['step-up', 3, 8, 10, 60, 4],
  biceps: ['db-curl', 2, 10, 12, 60, 4], triceps: ['triceps-pushdown', 2, 10, 12, 60, 4], face: ['face-pull', 2, 12, 15, 60, 5],
};
const TEMPLATES = {
  2: [['hand10', 'squat', 'pull', 'press', 'rdl', 'raise', 'lsit'], ['hand5', 'thrust', 'down', 'over', 'split', 'push', 'row', 'side']],
  3: [['hand10', 'squat', 'pull', 'press', 'rdl', 'lsit'], ['hand5', 'thrust', 'down', 'over', 'split', 'row', 'side'], ['hand10', 'legpress', 'pull', 'push', 'curl', 'onerow', 'lsit']],
  4: [['hand10', 'pull', 'press', 'row', 'lsit'], ['hand5', 'squat', 'rdl', 'split', 'side'], ['hand10', 'over', 'pull', 'push', 'onerow'], ['hand5', 'thrust', 'legpress', 'down', 'curl', 'lsit']],
  5: [['hand10', 'pull', 'press', 'row', 'lsit'], ['hand5', 'squat', 'rdl', 'side'], ['hand10', 'over', 'down', 'push'], ['hand5', 'thrust', 'split', 'curl'], ['hand5', 'pull', 'legpress', 'onerow', 'lsit']],
};
// One part of the body in each workout: legs, upper body, legs, upper body... The workouts go one after another
const SPLIT = [
  ['legs', ['thrust', 'squat', 'rdl', 'split', 'calf']], ['upper', ['hand10', 'pull', 'press', 'row', 'biceps', 'triceps', 'lsit']],
  ['legs', ['legpress', 'thrust', 'curl', 'oneleg', 'step']], ['upper', ['hand10', 'over', 'down', 'push', 'onerow', 'face', 'lsit']],
];
export const WEEKDAYS = { 1: [1], 2: [1, 4], 3: [1, 3, 5], 4: [1, 2, 4, 5], 5: [1, 2, 3, 5, 6], 6: [1, 2, 3, 4, 5, 6], 7: [0, 1, 2, 3, 4, 5, 6] };
const BIG = ['squat', 'db-bench', 'overhead-press', 'rdl', 'leg-press', 'hip-thrust'];
export const WARM_UP = 7; // minutes: 5 to 10

// ---------- time ----------
export function itemMinutes(item, typeOf) {
  const type = typeOf(item);
  if (type === 'practice') return item.hi;
  const work = (type === 'hold' ? item.hi + 5 : item.hi * 4) * (item.side ? 2 : 1);
  return (item.sets * (work + item.rest)) / 60 + .7; // 0.7 = walk to the next place
}
export const dayMinutes = (items, typeOf) => Math.round(items.reduce((sum, i) => sum + itemMinutes(i, typeOf), WARM_UP));

// ---------- the plan ----------
export const levelsFrom = profile => Object.fromEntries(Object.keys(PATHS).map(p => [p, startLevel(p, profile.start)]));

// profile = the answers. Returns { days, weekdays, levels, reasons }
export function createPlan(profile, { rules = RULES, all = LIBRARY, levels = levelsFrom(profile) } = {}) {
  const who = { equipment: profile.equipment, pain: profile.pain, avoid: profile.avoid, love: profile.love };
  const count = Math.min(5, Math.max(2, profile.days || 3)), limit = profile.minutes || 60;
  const goals = profile.goals?.length ? profile.goals : ['health'];
  const careful = profile.experience === 'new' || ['months', 'year'].includes(profile.pause);
  const typeOf = i => (i.path ? all[PATHS[i.path].levels[levels[i.path]]] : all[i.ex]).type;
  const parts = profile.split === 'parts';
  const reasons = [['days', { days: count, minutes: limit }], ['goal', { goals }], ...(parts ? [['parts', {}]] : [])];
  const swaps = new Map(), dropped = new Set();

  const pick = (id, used) => {
    if (usable(all[id], who) && !used.has(id)) return id;
    return alternatives(all[id], who, all).find(e => !used.has(e.id) && !e.family.startsWith('path-') && (!parts || half(e) === half(all[id])))?.id ?? null;
  };
  const pathOk = path => !profile.avoid?.includes(`path:${path}`) && PATHS[path].levels.every((id, n) => n !== levels[path] || usable(all[id], who))
    && !(path === 'handstand' && profile.pain?.some(x => ['wrists', 'shoulders', 'neck'].includes(x)));
  const wants = { handstand: goals.includes('calisthenics'), lsit: goals.includes('calisthenics'), pull: true, push: true };
  const spare = { pull: 'lat-pulldown', push: 'chest-press', lsit: 'dead-bug' };

  const days = (parts ? SPLIT.slice(0, count === 2 ? 2 : 4) : TEMPLATES[count].map(slots => [null, slots])).map(([part, slots], n) => {
    const used = new Set();
    const items = [];
    for (const key of slots) {
      const [name, sets, lo, hi, rest, prio] = T[key];
      const item = { id: newId('i'), sets, lo, hi, rest, prio };
      const path = name.startsWith('path:') ? name.slice(5) : null;
      if (path && wants[path] && pathOk(path)) {
        item.path = path;
        if (path === 'handstand') { item.lo = Math.min(lo, rules.handLo); item.hi = hi === 10 ? rules.handHi : rules.handLo; }
        else Object.assign(item, pathTarget(path, typeOf(item), rules));
      } else if (path === 'handstand') { dropped.add(profile.avoid?.includes('path:handstand') ? 'handstand-wish' : wants.handstand ? 'handstand-pain' : 'handstand-goal'); continue; } else {
        const want = path ? spare[path] : name === 'squat' && profile.experience === 'new' && usable(all['leg-press'], who) ? 'leg-press' : name;
        const id = pick(want, used);
        if (!id) { dropped.add(all[want].main[0]); continue; }
        if (id !== want) swaps.set(want, id);
        const e = all[id];
        item.ex = id; item.side = e.side;
        if (e.type === 'hold') Object.assign(item, { lo: 20, hi: 40 });
        else if (path || all[want].type === 'hold') Object.assign(item, { lo: 8, hi: 12 });
        used.add(id);
      }
      items.push(item);
    }
    // Many limits at once can leave a day almost empty: add simple, safe exercises
    for (const e of Object.values(all).sort((a, b) => a.level - b.level)) {
      if (items.length >= 3) break;
      if (used.has(e.id) || e.family.startsWith('path-') || !usable(e, who) || (part && !fits(part, e))) continue;
      used.add(e.id);
      items.push({ id: newId('i'), ex: e.id, side: e.side, sets: 3, lo: e.type === 'hold' ? 20 : 8, hi: e.type === 'hold' ? 40 : 12, rest: 60, prio: 3 });
    }
    return part ? { id: newId('d'), name: `part:${part}${n > 1 ? ':2' : ''}`, items } : { id: newId('d'), name: 'ABCDE'[n], items };
  });

  // Exercises you love: they take the place of a similar one, or come as a small extra
  for (const id of profile.love ?? []) {
    const e = all[id];
    if (!usable(e, who) || e.family.startsWith('path-') || days.some(d => d.items.some(i => i.ex === id))) continue;
    const slot = days.flatMap(d => d.items).find(i => i.ex && all[i.ex].family === e.family && !profile.love.includes(i.ex));
    const range = e.type === 'hold' ? { lo: 20, hi: 40 } : null;
    if (slot) Object.assign(slot, { ex: id, side: e.side }, range);
    else [...days].filter(d => !parts || half(e) === 'core' || partOf(d, levels, all) === (half(e) === 'lower' ? 'legs' : 'upper')).sort((a, b) => dayMinutes(a.items, typeOf) - dayMinutes(b.items, typeOf))[0].items
      .push({ id: newId('i'), ex: id, side: e.side, sets: 2, lo: 8, hi: 12, rest: 75, prio: 3, ...range });
    reasons.push(['love', { ex: id }]);
  }

  // Strength first: heavier weights, but only for people who train now
  if (goals[0] === 'strength' && !careful) {
    for (const i of days.flatMap(d => d.items)) if (BIG.includes(i.ex)) Object.assign(i, { lo: 4, hi: 6, rest: 150 });
    reasons.push(['heavy', {}]);
  } else if (goals.includes('strength') && careful) reasons.push(['heavyLater', {}]);

  // Muscle: more sets where the time allows it
  if (goals.includes('muscle') && !careful) {
    let added = 0;
    for (const m of MAJOR) {
      for (const day of days) {
        for (const i of day.items) {
          const e = i.ex && all[i.ex];
          if (!e || !e.main.includes(m) || i.sets > 3 || weekSets(days, levels, all)[m] >= rules.major) continue;
          i.sets++;
          if (dayMinutes(day.items, typeOf) > limit) i.sets--; else added++;
        }
      }
    }
    if (added) reasons.push(['moreSets', { sets: added }]);
  }

  // Too long? The least important sets go first
  days.forEach(day => {
    const cut = trim(day.items, limit, typeOf);
    if (cut.length) reasons.push(['cut', { day: day.name, minutes: limit, cut }]);
  });

  for (const [from, to] of swaps) reasons.push(['swap', { from, to }]);
  if (profile.pain?.length) reasons.push(['pain', { pain: profile.pain }]);
  for (const d of dropped) reasons.push([{ 'handstand-pain': 'noHandPain', 'handstand-goal': 'noHandGoal', 'handstand-wish': 'noHandWish' }[d] ?? 'noExercise', { muscle: d }]);
  const paths = [...new Set(days.flatMap(d => d.items).map(i => i.path).filter(Boolean))];
  if (paths.length) reasons.push(['levels', { paths, levels, unknown: Object.values(profile.start ?? {}).every(x => x === null) }]);
  if (careful || profile.pause === 'weeks') reasons.push(['light', {}]);
  return { days, weekdays: WEEKDAYS[count], levels, reasons };
}

// ---------- workouts for one part of the body ----------
// part: what may be inside. ways: several workouts to choose from, the most important exercise is first
export const PARTS = {
  legs: { muscles: ['quads', 'hamstrings', 'glutes', 'calves'], ways: {
    glutes: ['hip-thrust', 'rdl', 'bulgarian-squat', 'step-up', 'back-extension'], thighs: ['squat', 'leg-press', 'split-squat', 'leg-extension', 'calf-raise'],
    hams: ['deadlift', 'leg-curl', 'glute-bridge', 'single-leg-rdl', 'calf-raise'], all: ['goblet-squat', 'hip-thrust', 'lunge', 'leg-curl', 'calf-raise'] } },
  back: { muscles: ['back', 'biceps', 'triceps'], ways: {
    wide: ['lat-pulldown', 'seated-row', 'db-curl', 'triceps-pushdown', 'inverted-row'], strong: ['barbell-row', 'lat-pulldown', 'db-row', 'triceps-extension', 'db-curl'],
    arms: ['db-row', 'db-curl', 'triceps-extension', 'band-curl', 'triceps-pushdown'] } },
  chest: { muscles: ['chest', 'shoulders', 'triceps'], ways: {
    press: ['db-bench', 'overhead-press', 'cable-fly', 'lateral-raise', 'triceps-pushdown'], shoulders: ['db-shoulder-press', 'lateral-raise', 'incline-db-bench', 'reverse-fly', 'face-pull'],
    easy: ['chest-press', 'machine-shoulder-press', 'floor-press', 'face-pull', 'triceps-extension'] } },
  upper: { muscles: ['chest', 'back', 'shoulders', 'biceps', 'triceps'], ways: {
    all: ['db-bench', 'lat-pulldown', 'overhead-press', 'seated-row', 'db-curl', 'triceps-pushdown'], strong: ['bench-press', 'barbell-row', 'overhead-press', 'chin-up', 'face-pull'],
    shape: ['incline-db-bench', 'db-row', 'db-shoulder-press', 'reverse-fly', 'db-curl', 'triceps-extension'] } },
  core: { muscles: ['core'], ways: { calm: ['dead-bug', 'side-plank', 'bird-dog'], strong: ['hanging-knee-raise', 'hollow-hold', 'pallof-press'], mix: ['pallof-press', 'dead-bug', 'hollow-hold', 'side-plank'] } },
};
const fits = (part, e) => e.main.every(m => PARTS[part].muscles.includes(m));

// The part of the body of any workout: also for the workouts you made yourself. null = mixed or empty
export function partOf(day, levels, all = LIBRARY) {
  const found = day.items.filter(i => i.path !== 'handstand' && i.path !== 'lsit').map(i => (i.path ? all[PATHS[i.path].levels[levels[i.path]]] : all[i.ex])).filter(Boolean);
  const main = found.filter(e => half(e) !== 'core');
  if (!main.length) return found.length ? 'core' : null;
  return ['legs', 'back', 'chest', 'upper'].find(p => main.every(e => fits(p, e))) ?? null;
}

// Workouts to choose from for one part. paths = calisthenics that you want to add
export function offers(part, profile, { rules = RULES, all = LIBRARY, levels = levelsFrom(profile), paths = [] } = {}) {
  const who = { equipment: profile.equipment, pain: profile.pain, avoid: profile.avoid, love: profile.love }, limit = profile.minutes || 60;
  const typeOf = i => (i.path ? all[PATHS[i.path].levels[levels[i.path]]] : all[i.ex]).type;
  const easy = profile.experience === 'new' || ['months', 'year'].includes(profile.pause), strong = profile.goals?.[0] === 'strength' && !easy;
  const extra = paths.filter(p => usable(all[PATHS[p].levels[levels[p]]], who)).map(path => (path === 'handstand'
    ? { id: newId('i'), path, sets: 1, lo: rules.handLo, hi: rules.handHi, rest: 0, prio: 2 }
    : { id: newId('i'), path, sets: 3, ...pathTarget(path, typeOf({ path }), rules), rest: path === 'lsit' ? 60 : 90, prio: 2 }));
  const seen = new Set(), out = [];
  for (const [key, wish] of Object.entries(PARTS[part].ways)) {
    const used = new Set();
    for (const id of wish) {
      const free = e => fits(part, e) && usable(e, who) && !used.has(e.id) && !e.family.startsWith('path-') && !(profile.experience === 'new' && e.level > 2);
      const e = free(all[id]) ? all[id] : alternatives(all[id], who, all).find(free);
      if (e) used.add(e.id);
    }
    if (used.size < (part === 'core' ? 2 : 3)) continue;
    const items = [...used].map((id, n) => {
      const e = all[id], big = n < 2 && e.type === 'weight' && e.main.some(m => MAJOR.includes(m));
      return { id: newId('i'), ex: id, side: e.side, sets: e.main.every(m => !MAJOR.includes(m)) && part !== 'core' ? 2 : 3, ...(e.type === 'hold' ? { lo: 20, hi: 40 } : strong && BIG.includes(id) ? { lo: 4, hi: 6 } : { lo: big ? 8 : 10, hi: big ? 10 : 12 }),
        rest: e.type === 'hold' ? 45 : strong && BIG.includes(id) ? 150 : big ? 90 : 60, prio: n < 2 ? 1 : n + 1 };
    });
    // Skills first, while you are fresh. The L-sit is last
    const day = { key, part, items: [...extra.filter(i => i.path !== 'lsit'), ...items, ...extra.filter(i => i.path === 'lsit')].map(i => ({ ...i, id: newId('i') })) };
    trim(day.items, limit, typeOf);
    day.minutes = dayMinutes(day.items, typeOf);
    const mark = day.items.map(i => i.ex ?? i.path).sort().join();   // few exercises: two offers can be the same
    if (!seen.has(mark)) out.push(day);
    seen.add(mark);
  }
  return out;
}

// Takes away sets until the day fits. Returns what was removed: [{ item, sets }]
export function trim(items, limit, typeOf) {
  const cut = new Map();
  const over = () => dayMinutes(items, typeOf) > limit;
  const note = i => { const c = cut.get(i.id) ?? { ex: i.ex, path: i.path, sets: 0, minutes: 0, all: false }; cut.set(i.id, c); return c; };
  const weakest = list => [...list].sort((a, b) => b.prio - a.prio || items.indexOf(b) - items.indexOf(a))[0];
  const hand = items.find(i => i.path === 'handstand' && i.hi > i.lo);
  if (over() && hand) { note(hand).minutes = hand.hi - hand.lo; hand.hi = hand.lo; }
  while (over()) {
    const small = weakest(items.filter(i => i.sets > 2));
    if (small) { small.sets--; note(small).sets++; continue; }
    if (items.length <= 3) break;
    const out = weakest(items);
    Object.assign(note(out), { all: true });
    items.splice(items.indexOf(out), 1);
  }
  return [...cut.values()];
}

export const weekSets = (days, levels, all = LIBRARY) => muscleSets(days.flatMap(d => d.items)
  .map(i => ({ exercise: i.path ? all[PATHS[i.path].levels[levels[i.path]]] : all[i.ex], sets: i.path === 'handstand' ? 0 : i.sets })), MUSCLES);

// ---------- which workout is next ----------
// done = finished workouts [{ date, day }]. A missed day only moves the workout, it is never lost.
// Returns { state: 'today' | 'rest' | 'done' | 'empty', index, date, movedFrom }
export function nextWorkout(plan, done, today) {
  const { days, weekdays } = plan;
  if (!days.length) return { state: 'empty' };
  const past = done.filter(w => w.date <= today).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : (a.end ?? 0) - (b.end ?? 0)));
  const lastPlanned = past.filter(w => days.some(d => d.id === w.day)).at(-1);
  const index = lastPlanned ? (days.findIndex(d => d.id === lastPlanned.day) + 1) % days.length : 0;
  const last = past.at(-1)?.date;
  const pause = weekdays.length <= 3 ? 2 : 1;                       // up to 3 days a week: a rest day between workouts
  let from = plan.start ?? today;
  if (last && addDays(last, 1) > from) from = addDays(last, 1);
  let planned = from;
  if (weekdays.length) while (!weekdays.includes(weekday(planned))) planned = addDays(planned, 1);
  let date = planned;
  if (last && date < addDays(last, pause)) date = addDays(last, pause);
  if (date < today) date = today;
  if (past.some(w => w.date === today)) return { state: 'done', index, date };
  return { state: date === today ? 'today' : 'rest', index, date, movedFrom: planned < date ? planned : null };
}

// The boxes on the "This week" card: finished workouts first, then the next ones. A box without a date does not fit in this week any more
export function weekSteps(plan, done, today, running = null) {
  const start = addDays(today, -((weekday(today) + 6) % 7)), end = addDays(start, 6), past = done.filter(w => w.date <= today);
  const steps = past.filter(w => w.date >= start).map(w => ({ state: 'done', name: w.name, date: w.date }));
  let first = true, at = today;
  while (plan.days.length && steps.length < plan.weekdays.length) {
    const n = nextWorkout(plan, past, at), day = first && running ? { id: running.day, name: running.name } : plan.days[n.index], date = first && running ? today : n.date;
    steps.push({ state: first ? 'next' : 'later', name: day.name, date: date <= end ? date : null, on: date });
    past.push({ date, day: day.id, end: Infinity }); at = date; first = false;
  }
  return steps;
}
