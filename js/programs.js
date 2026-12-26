// Full workouts for one skill: handstand, L-sit, pull-up, push-up. One workout for each level, so it grows with you.
// The numbers come from public programs (the links are in Settings → Where the rules come from).
// Order: get ready → the skill, while you are fresh → an easier drill → strength → a stretch.
import { LIBRARY, PATHS, usable } from './exercises.js';
import { RULES, pathTarget } from './rules.js';
import { newId } from './planner.js';

export const SKILLS = ['handstand', 'lsit', 'pull', 'push'];
export const PER_WEEK = '2–3';
export const WARM = { handstand: ['wrists', 'shoulders', 'spine'], lsit: ['wrists', 'shoulders', 'hips'], pull: ['shoulders', 'spine', 'wrists'], push: ['wrists', 'shoulders', 'spine'] };

// One line: exercise | sets | from-to | rest in seconds.  "a/b/c" = the first one that fits your equipment and your body.
// "*" = your level now. "=" = the numbers from the rules of the path. "hold" = count seconds, not minutes.
const HAND = ['wrist-rocks|2|8-10|20', 'shoulder-opener|2|20-30|20'];
const PRESS = 'pike-push-up/db-shoulder-press/band-shoulder-press/incline-push-up';
const ROW = 'inverted-row/seated-row/db-row/band-row/prone-pull';
const CURL = 'db-curl/band-curl';
const CHEST = 'db-bench/floor-press/chest-press/band-press';
const ARMS = 'triceps-extension/triceps-pushdown';
const BACK = 'db-row/band-row/seated-row/prone-pull'; // a little pulling, so that the shoulders stay in balance
const STAGES = {
  handstand: [
    [...HAND, '*|1|3-5|0', 'plank-shrugs|3|8-10|45', 'plank|3|20-30|60|hold', 'pike-hold|3|10-20|60|hold', 'hollow-hold/dead-bug|3|15-30|45', 'lat-stretch|1|20-30|15'],
    [...HAND, '*|4|30-45|60|hold', 'plank-shrugs|3|8-10|45', 'pike-hold|3|15-30|60|hold', 'plank-taps|3|10-16|45', 'hollow-hold/dead-bug|3|20-30|45', 'lat-stretch|1|20-30|15'],
    [...HAND, '*|4|20-30|75|hold', 'box-pike-hold|3|15-30|75', 'exit-practice|2|3-5|45', 'plank-taps|3|12-20|45', 'hollow-hold/dead-bug|3|20-40|45', 'lat-stretch|1|20-30|15'],
    [...HAND, 'wall-walk|2|2-4|75', '*|5|15-30|90|hold', 'exit-practice|2|3-5|45', `${PRESS}|3|5-8|90`, 'hollow-hold/dead-bug|3|20-40|45', 'lat-stretch|1|20-30|15'],
    [...HAND, 'chest-wall-handstand|2|30-45|90|hold', '*|5|3-5|75|hold', 'kick-up|3|4-6|60', 'exit-practice|2|3-5|45', `${PRESS}|3|5-8|90`, 'hollow-hold/dead-bug|3|30-45|45', 'lat-stretch|1|20-30|15'],
    [...HAND, 'chest-wall-handstand|2|30-45|90|hold', '*|8|3-10|60|hold', 'toe-pulls|3|5-10|75|hold', 'exit-practice|1|3-5|30', `${PRESS}|3|6-10|90`, 'hollow-hold/dead-bug|3|30-45|45', 'lat-stretch|1|20-30|15'],
    [...HAND, 'chest-wall-handstand|2|45-60|90|hold', '*|8|10-30|75|hold', 'toe-pulls|3|10-15|75|hold', `${PRESS}|3|6-10|90`, 'hollow-hold/dead-bug|3|30-45|45', 'lat-stretch|1|20-30|15'],
  ],
  lsit: [
    ['wrist-rocks|2|8-10|20', 'pike-stretch|2|20-30|20', '*|3|=|60', 'support-hold/plank-shrugs|3|=|60', 'pike-lifts/dead-bug|3|6-10|45', 'hanging-knee-raise/dead-bug/hollow-hold|3|6-10|60', 'hip-flexor-stretch|1|20-30|15'],
    ['wrist-rocks|2|8-10|20', 'pike-stretch|2|20-30|20', '*|3|=|60', 'lsit-foot|2|15-30|60', 'support-hold/plank-shrugs|3|=|60', 'pike-lifts/dead-bug|3|8-10|45', 'hanging-knee-raise/dead-bug/hollow-hold|3|8-12|60', 'hip-flexor-stretch|1|20-30|15'],
    ['wrist-rocks|2|8-10|20', 'pike-stretch|2|20-30|20', '*|3|=|60', 'lsit-one-foot|2|15-30|60', 'support-hold/plank-shrugs|3|=|60', 'pike-lifts/dead-bug|3|8-12|45', 'hanging-knee-raise/hollow-hold/dead-bug|3|8-12|60', 'hip-flexor-stretch|2|20-30|15'],
    ['wrist-rocks|2|8-10|20', 'pike-stretch|2|20-30|20', '*|3|=|60', 'lsit-tuck|2|20-30|60', 'pike-lifts/dead-bug|3|10-12|45', 'hanging-leg-raise/hollow-hold/dead-bug|3|5-8|75', 'hip-flexor-stretch|2|20-30|15'],
    ['wrist-rocks|2|8-10|20', 'pike-stretch|2|20-30|20', '*|4|=|60', 'lsit-adv-tuck|2|20-30|60', 'pike-lifts/dead-bug|3|10-15|45', 'hanging-leg-raise/hollow-hold/dead-bug|3|6-10|75', 'hip-flexor-stretch|2|20-30|15'],
    ['wrist-rocks|2|8-10|20', 'pike-stretch|2|20-30|20', '*|4|=|75', 'lsit-one-leg|2|15-30|60', 'pike-lifts/dead-bug|3|12-15|45', 'hanging-leg-raise/hollow-hold/dead-bug|3|8-12|75', 'hip-flexor-stretch|2|20-30|15'],
  ],
  pull: [
    ['*|3|=|60', 'scapular-pull|3|5-8|60', `${ROW}|3|8-10|90`, 'lat-pulldown/band-pulldown|3|8-12|90', 'hollow-hold/dead-bug|3|15-30|45', 'lat-stretch|2|20-30|15'],
    ['dead-hang|2|20-30|45', '*|3|=|60', 'band-pull-up/lat-pulldown|3|3-5|90', `${ROW}|3|8-10|90`, `${CURL}|2|10-12|60`, 'hollow-hold/dead-bug|3|20-30|45', 'lat-stretch|2|20-30|15'],
    ['dead-hang|1|20-30|45', 'scapular-pull|2|6-8|45', '*|3|=|120', 'chin-hold|3|5-15|75', `${ROW}|3|8-10|90`, `${CURL}|2|10-12|60`, 'hollow-hold/dead-bug|3|20-40|45', 'lat-stretch|2|20-30|15'],
    ['dead-hang|1|20-30|45', 'scapular-pull|2|6-8|45', '*|3|=|120', 'band-pull-up/lat-pulldown|2|5-8|90', 'chin-hold|2|10-20|75', `${ROW}|3|8-12|90`, 'hollow-hold/dead-bug|3|20-40|45', 'lat-stretch|2|20-30|15'],
    ['dead-hang|1|20-30|45', 'scapular-pull|2|8-10|45', '*|4|=|120', 'negative-pull-up|2|3-5|90', `${ROW}|3|8-12|90`, `${CURL}|2|8-12|60`, 'hanging-knee-raise|3|8-12|60', 'lat-stretch|2|20-30|15'],
    ['dead-hang|1|20-30|45', 'scapular-pull|2|8-10|45', '*|3|=|150', 'pull-up|3|5-8|120', 'lsit-tuck|3|10-30|60', `${ROW}|3|8-12|90`, 'hanging-leg-raise|3|6-10|75', 'lat-stretch|2|20-30|15'],
  ],
  push: [
    [...HAND, '*|3|=|60', 'plank-shrugs|2|8-10|45', `${CHEST}|3|8-10|75`, `${BACK}|3|8-10|75`, 'plank|3|15-20|45|hold', 'hollow-hold/dead-bug|2|15-30|45', 'lat-stretch|1|20-30|15'],
    [...HAND, '*|3|=|90', 'wall-push-up|2|8-12|60', 'plank-shrugs|2|8-10|45', `${CHEST}|3|8-10|75`, `${BACK}|3|8-10|75`, 'plank|3|20-30|45|hold', 'lat-stretch|1|20-30|15'],
    [...HAND, '*|3|=|90', 'incline-push-up|3|8-12|75', 'plank-shrugs|2|8-10|45', `${CHEST}|3|8-10|75`, `${BACK}|3|8-10|75`, 'plank|3|20-40|45|hold', 'lat-stretch|1|20-30|15'],
    [...HAND, '*|3|=|120', 'incline-push-up|3|8-12|75', `${ARMS}|2|8-12|60`, `${BACK}|3|8-12|75`, 'plank-taps|3|10-16|45', 'hollow-hold/dead-bug|3|20-30|45', 'lat-stretch|1|20-30|15'],
    [...HAND, '*|3|=|120', 'push-up|3|6-10|90', `${PRESS}|3|6-10|90`, `${BACK}|3|8-12|75`, 'plank-taps|3|12-20|45', 'hollow-hold/dead-bug|3|20-40|45', 'lat-stretch|1|20-30|15'],
    [...HAND, '*|3|=|120', 'diamond-push-up|3|5-8|90', 'push-up|2|8-12|90', `${BACK}|3|8-12|75`, 'pike-hold|3|15-30|60|hold', 'hollow-hold/dead-bug|3|20-40|45', 'lat-stretch|1|20-30|15'],
  ],
};

// The workout for a skill at a level. who = { equipment, pain, avoid }.
// null = the skill itself does not fit your equipment or your body now. Something small that does not fit is just left out.
export function skillItems(path, level, who, { rules = RULES, all = LIBRARY } = {}) {
  const now = PATHS[path].levels[level], used = new Set([now]);
  if (!STAGES[path] || !usable(all[now], who)) return null;
  const items = [];
  for (const line of STAGES[path][level]) {
    const [names, sets, range, rest, as] = line.split('|'), main = names === '*';
    const e = main ? all[now] : names.split('/').map(id => all[id]).find(x => usable(x, who) && !used.has(x.id));
    if (!e) continue;
    used.add(e.id);
    const first = all[main ? now : names.split('/')[0]], type = as ?? e.type;
    let [lo, hi] = range === '=' ? Object.values(pathTarget(path, e.type, rules)) : range.split('-').map(Number);
    if (!main && !as && first.type !== e.type) [lo, hi] = e.type === 'hold' ? [15, 30] : [8, 12]; // seconds and reps are not the same numbers
    items.push({ id: newId('i'), ...(main ? { path, ...(range !== '=' && { own: true }) } : { ex: e.id }), sets: Number(sets), lo, hi, rest: Number(rest), prio: main ? 1 : 3, ...(type !== e.type && { as: type }) });
  }
  return items;
}
// The same work? Then the app may change it when your level changes. Your own changes stay
// (The numbers of a path come from Settings, so new numbers there are not a change of the workout)
const plain = items => JSON.stringify(items.map(({ id, prio, ...x }) => { if (x.path && !x.own) { delete x.lo; delete x.hi; } return Object.entries(x).sort(); }));
export const sameItems = (a, b) => plain(a) === plain(b);
