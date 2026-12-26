// All training math. No screens here, so every rule can be tested.
import { addDays, daysBetween } from './time.js';
import { PATHS } from './exercises.js';

export const RULES = {
  ups: 2,          // workouts at the top of the range before "add weight"
  downs: 2,        // workouts below the range before "take less"
  cut: 10,         // % less weight after that
  breakDays: 14,   // a break of this many days = a lighter first week
  lightCut: 15,    // % less weight in the lighter week
  spare: 2,        // good reps left at the end of a set
  repsLo: 5, repsHi: 8,                           // pull-up path: from, to
  pushLo: 5, pushHi: 8, repTimes: 2,              // push-up path: from, to; repTimes is for both
  holdLo: 10, holdHi: 30, holdTimes: 1,           // L-sit path (and dead hang)
  handLo: 5, handHi: 10,                          // minutes of handstand practice
  hand: [3, 45, 30, 30, 5, 10, 30],               // goals for each handstand level: the first is workouts, the others are seconds
  major: 10, minor: 6,                            // weekly sets for big and small muscle groups
};

export const round = (n, digits = 2) => Math.round((n + Number.EPSILON) * 10 ** digits) / 10 ** digits;

// ---------- numbers ----------
// Estimated 1-rep max (Epley). Only for sets of 1 to 10 reps with a weight.
export const oneRepMax = (kg, reps) => (kg > 0 && reps >= 1 && reps <= 10 ? round(kg * (1 + reps / 30), 1) : null);
const part = (kg, weight) => (kg >= 0 && kg !== null && weight > 0 && kg <= weight ? round(kg / weight * 100, 1) : null);
export const musclePercent = (muscleKg, weightKg) => part(muscleKg, weightKg);
// The machine gives % or kg. Without the %, it comes from the kg and the weight.
export const fatPercent = check => check.fatPct ?? part(check.fatKg ?? null, check.weight);

// Fat, skeletal muscle and everything else (water, bones, organs). null = a number is missing or impossible
export function bodyParts(check) {
  const fat = fatPercent(check), muscle = musclePercent(check.muscle ?? null, check.weight);
  const rest = fat === null || muscle === null || fat + muscle > 100 ? null : round(100 - fat - muscle, 1);
  return { fat, muscle, rest };
}

// The average of the last 7 days for each day with a weight
export const weekAverage = points => points.map(p => {
  const near = points.filter(x => x.date <= p.date && x.date > addDays(p.date, -7));
  return { date: p.date, value: round(near.reduce((sum, x) => sum + x.value, 0) / near.length, 2) };
});

// ---------- weight for today ----------
// The weight of most sets. When two weights are equal in number: the bigger one.
export function usual(sets) {
  const count = new Map();
  for (const s of sets) count.set(s.w, (count.get(s.w) ?? 0) + 1);
  return [...count].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0]?.[0] ?? null;
}
const amount = s => s.s ?? s.r ?? 0;
const atTop = (session, target) => session.sets.length >= target.sets && session.sets.every(s => amount(s) >= target.hi);
const below = (session, target) => session.sets.filter(s => amount(s) < target.lo).length > session.sets.length / 2;

// A lighter week: after a long break, or in the first week of a new plan.
// dates = days of finished workouts. Returns null or { gap, before }
export function lightWeek(dates, today, rules = RULES, firstWeek = null) {
  const days = [...new Set(dates)].filter(d => d <= today).sort();
  if (!days.length) return firstWeek && daysBetween(firstWeek, today) < 7 ? { gap: 0, before: null } : null;
  const gapNow = daysBetween(days.at(-1), today);
  if (gapNow >= rules.breakDays) return { gap: gapNow, before: days.at(-1) };
  for (let i = days.length - 1; i > 0; i--) {
    if (daysBetween(days[i], today) > 6) break;
    const gap = daysBetween(days[i - 1], days[i]);
    if (gap >= rules.breakDays) return { gap, before: days[i - 1] };
  }
  return firstWeek && daysBetween(firstWeek, today) < 7 ? { gap: 0, before: null } : null;
}

// sessions = older workouts of this exercise, the newest is last: { date, light, sets: [{ w, r }] }
// target = { sets, lo, hi }. The answer is only a suggestion: { kind, weight, from }
export function suggestWeight({ sessions, target, step = 2.5, rules = RULES, light = null }) {
  const past = sessions.map(s => ({ ...s, sets: s.sets.filter(x => x.w !== null && x.w !== undefined) })).filter(s => s.sets.length);
  if (!past.length) return { kind: 'test', weight: null };
  const last = past.at(-1), now = usual(last.sets);
  const less = (kg, percent) => {
    const w = round(Math.floor(round(kg * (1 - percent / 100) / step, 4)) * step);
    return Math.max(0, w < kg ? w : round(kg - step));
  };
  if (light) {
    const before = past.filter(s => !s.light && (!light.before || s.date <= light.before)).at(-1);
    return before ? { kind: 'light', weight: less(usual(before.sets), rules.lightCut), from: usual(before.sets) } : { kind: 'same', weight: now, from: now };
  }
  if (last.light) {
    const before = past.filter(s => !s.light).at(-1);
    // Two months or more away: do not jump back, grow from the light weight
    if (before && usual(before.sets) > now && daysBetween(before.date, last.date) < 56) return { kind: 'back', weight: usual(before.sets), from: now };
    return { kind: 'same', weight: now, from: now };
  }
  const recent = n => { const x = past.slice(-n); return x.length === n && x.every(s => !s.light && usual(s.sets) === now) ? x : null; };
  if (recent(rules.ups)?.every(s => atTop(s, target))) return { kind: 'more', weight: round(now + step), from: now };
  if (now > 0 && recent(rules.downs)?.every(s => below(s, target))) return { kind: 'less', weight: less(now, rules.cut), from: now };
  return { kind: 'same', weight: now, from: now };
}

// Exercises without weight: is it time for something harder?
export function suggestReps({ sessions, target, rules = RULES }) {
  const past = sessions.filter(s => s.sets.length && !s.light);
  if (!past.length) return { kind: 'first' };
  const recent = past.slice(-rules.ups);
  return { kind: recent.length === rules.ups && recent.every(s => atTop(s, target)) ? 'harder' : 'same' };
}

// ---------- calisthenics levels ----------
// The range for one level of a path
export function pathTarget(path, type, rules = RULES) {
  if (type === 'practice') return { lo: rules.handLo, hi: rules.handHi };
  if (type === 'hold') return { lo: rules.holdLo, hi: rules.holdHi };
  return path === 'push' ? { lo: rules.pushLo, hi: Math.max(rules.pushHi, rules.pushLo) } : { lo: rules.repsLo, hi: rules.repsHi };
}

// sessions of the current level: { date, light, target: { sets, lo, hi }, form, sets: [{ r | s }], minutes }
// Returns { have, need, unit, ready }: "I have 1 of 2 workouts"
export function levelProgress(path, level, sessions, type, rules = RULES) {
  const last = level >= PATHS[path].levels.length - 1;
  if (path === 'handstand') {
    const goal = rules.hand[level];
    const have = level === 0 ? new Set(sessions.filter(s => s.minutes > 0 || s.sets.length).map(s => s.date)).size
      : Math.max(0, ...sessions.flatMap(s => s.sets.map(x => x.s ?? 0)));
    return { have: Math.min(have, goal), need: goal, unit: level === 0 ? 'workouts' : 'seconds', ready: !last && have >= goal, last };
  }
  const need = type === 'hold' ? rules.holdTimes : rules.repTimes;
  const goal = pathTarget(path, type, rules).hi;
  let have = 0;
  for (const s of [...sessions].reverse()) {
    if (s.light) continue;
    const good = s.sets.length >= 3 && s.sets.every(x => amount(x) >= goal) && (type === 'hold' || s.form === true);
    if (!good || have === need) break;
    have++;
  }
  return { have, need, unit: 'times', goal, ready: !last && have >= need, last };
}

// The first level from the first questions. null = "I don't know"
export function startLevel(path, { pullups = null, pushups = null, hang = null, wall = null, tuck = null } = {}) {
  if (path === 'pull') return pullups >= 10 ? 5 : pullups >= 5 ? 4 : pullups >= 1 ? 3 : hang >= 30 ? 1 : 0;
  if (path === 'push') return pushups === null ? 1 : pushups >= 25 ? 4 : pushups >= 8 ? 3 : pushups >= 1 ? 2 : 0;
  if (path === 'handstand') return wall >= 45 ? 4 : wall >= 15 ? 3 : wall >= 1 ? 2 : 0;
  return tuck >= 30 ? 3 : tuck >= 10 ? 2 : tuck >= 1 ? 1 : 0;
}

// ---------- records ----------
export function best(sessions) {
  const sets = sessions.flatMap(s => s.sets);
  const top = list => { const x = list.filter(n => n > 0); return x.length ? Math.max(...x) : null; };
  return {
    weight: top(sets.map(s => s.w)), reps: top(sets.map(s => s.r)), seconds: top(sets.map(s => s.s)),
    max: top(sets.map(s => oneRepMax(s.w, s.r))),
  };
}
// The first result of an exercise is a start, not a record
export function newRecords(now, before, type) {
  if (!before.some(s => s.sets.length) || !now.sets.length) return [];
  const a = best(before), b = best([now]);
  const kinds = type === 'weight' ? ['weight', 'max'] : type === 'reps' ? ['reps'] : ['seconds'];
  return kinds.filter(k => b[k] !== null && b[k] > (a[k] ?? 0)).map(k => ({ kind: k, value: b[k], before: a[k] }));
}

// Sets for each muscle. A helping muscle gets half a set.
export function muscleSets(entries, muscles) {
  const sum = Object.fromEntries(muscles.map(m => [m, 0]));
  for (const { exercise, sets } of entries) {
    if (exercise?.prep) continue;
    for (const m of exercise?.main ?? []) if (m in sum) sum[m] += sets;
    for (const m of exercise?.help ?? []) if (m in sum) sum[m] += sets / 2;
  }
  return sum;
}
