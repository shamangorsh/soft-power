// Progress: only compared with your own past results
import { h, icon, glass, pills, sheet, thumb, nameOf } from './ui.js';
import { t, num, exName, language } from './text.js';
import { finishedWorkouts, sessions, exercise, muscleEntries, rules, levelHistory, levelOf, list } from './store.js';
import { MUSCLES, MAJOR, PATHS } from './exercises.js';
import { best, muscleSets } from './rules.js';
import { today, addDays, monday, addMonths, showDay, weekday } from './time.js';
import { lineChart } from './chart.js';
import { setText, recordText } from './workout.js';
import { tryNow } from './skills.js';
import { draw, open } from './app.js';

let range = '3m', chosen = null, metric = null, path = 'pull', week = null, month = null;
const DAYS = { '1m': 30, '3m': 91, '1y': 365, all: null };
const from = () => (DAYS[range] ? addDays(today(), -DAYS[range]) : '0000-00-00');
const METRICS = { weight: ['weight', 'reps', 'max'], reps: ['reps'], hold: ['seconds'], practice: ['seconds'] };
const UNIT = { weight: 'kg', max: 'kg', reps: 'repsUnit', seconds: 'sec' };
export const daily = (id, kind, since = from()) => { // the best result of each day
  const by = new Map();
  for (const s of sessions(id)) { const v = best([s])[kind]; if (v !== null && s.date >= since) by.set(s.date, Math.max(v, by.get(s.date) ?? 0)); }
  return [...by].map(([date, value]) => ({ date, value }));
};

export default {
  view() {
    const done = finishedWorkouts(), counts = new Map();
    for (const w of done) for (const i of w.items) if (i.log.some(s => s.done)) counts.set(i.ex, (counts.get(i.ex) ?? 0) + 1);
    const ids = [...counts].sort((a, b) => b[1] - a[1]).map(x => x[0]);
    if (!ids.includes(chosen)) chosen = ids.find(id => exercise(id)?.type === 'weight') ?? ids[0] ?? null;
    const e = chosen && exercise(chosen), kinds = e ? METRICS[e.type] : [];
    if (!kinds.includes(metric)) metric = kinds[0];
    const now = today(), w0 = week ?? monday(now), sets = muscleSets(muscleEntries(w0, addDays(w0, 6)), MUSCLES), r = rules(), m = month ?? now.slice(0, 7);
    return h`<header class="top"><span></span><div class="title-pill">${t('tab-progress')}</div>${glass('settings', 'cog', t('settings'))}</header>
      ${pills('range', [['1m', t('range1')], ['3m', t('range3')], ['1y', t('range12')], ['all', t('rangeAll')]], range, 'four')}
      ${weightCard(ids)}
      <section class="card stack"><h2>${t('byExercise')}</h2>${e ? h`<label class="field">${t('exercise')}<select data-field="exercise">${ids.map(id => h`<option value="${id}" ${id === chosen ? 'selected' : ''}>${nameOf(exercise(id) ?? { id })}</option>`)}</select></label>
        ${kinds.length > 1 ? pills('metric', kinds.map(k => [k, t(`metric-${k}`)]), metric, 'four') : ''}${metric === 'max' ? h`<p class="muted">${t('estimateNote')}</p>` : ''}
        ${lineChart({ series: [{ name: t(`metric-${metric}`), color: '--c1', points: daily(chosen, metric) }], unit: t(UNIT[metric]), label: `${nameOf(e)}: ${t(`metric-${metric}`)}` })}` : h`<p class="empty">${t('noWorkouts')}</p>`}</section>
      ${skillCard()}
      <section class="card" data-side="wide"><div class="between"><h2>${t('weekSets')}</h2></div><div class="between">${glass('week', 'back', t('weekBefore'), addDays(w0, -7))}<b>${showDay(w0, language())} – ${showDay(addDays(w0, 6), language())}</b><button class="glass" data-do="week" data-id="${addDays(w0, 7)}" aria-label="${t('weekAfter')}" ${w0 >= monday(now) ? 'disabled' : ''}>${icon('next')}</button></div>
        <div class="muscles">${MUSCLES.map(x => { const goal = MAJOR.includes(x) ? r.major : r.minor, top = goal * 2; /* the target line stands in the middle of every bar */ return h`<div class="muscle"><span>${t(`muscle-${x}`)}</span><span class="target" aria-hidden="true"><i style="width:${Math.min(100, sets[x] / top * 100)}%"></i><u style="left:${Math.min(99, goal / top * 100)}%"></u></span><span>${num(sets[x], 1)} / ${goal}</span></div>`; })}</div>
        <p class="muted">${t('weekSetsNote')}</p></section>
      <section class="card" data-side="right">${calendar(m, done)}</section>
      <section class="card" data-side="right"><h2>${t('records')}</h2>${records(ids)}</section>
      <section class="card stack" data-side="right"><h2>${t('beginners')}</h2><p>${t('beginnersText')}</p><p><b>${t('beginnersNote')}</b></p><a href="https://pubmed.ncbi.nlm.nih.gov/17313289/" target="_blank" rel="noopener">${t('openStudy')}</a></section>`;
  },
  field(name, value) { if (name === 'exercise') { chosen = value; metric = null; draw(); } },
  act(name, el) {
    const id = el.dataset.id;
    if (name === 'settings') return open('settings');
    if (name === 'range') range = id;
    if (name === 'metric') metric = id;
    if (name === 'path') path = id;
    if (name === 'try') return tryNow(path);
    if (name === 'exercise') return exerciseSheet(id);
    if (name === 'week') week = id;
    if (name === 'month') month = id;
    if (name === 'day') return daySheet(id);
    draw();
  },
};

// "From 40 to 47.5 kg" for every exercise with a weight. A tap opens the line and all results
const change = points => { const a = points[0].value, b = points.at(-1).value, d = Math.round((b - a) * 100) / 100; return { a, b, d }; };
function weightCard(ids) {
  const rows = ids.filter(id => exercise(id)?.type === 'weight').map(id => ({ id, points: daily(id, 'weight') })).filter(x => x.points.length);
  const row = ({ id, points }) => { const { a, b, d } = change(points); return h`<button class="item" data-do="exercise" data-id="${id}">${thumb(exercise(id))}<span class="grow"><b class="break">${nameOf(exercise(id))}</b><span class="muted num">${a === b ? `${num(b)} ${t('kg')}` : t('fromTo', num(a), num(b))}</span></span>${d ? h`<span class="tag num">${d > 0 ? '+' : '−'}${num(Math.abs(d))} ${t('kg')}</span>` : icon('next')}</button>`; };
  return h`<section class="card stack"><h2>${t('weights')}</h2><p class="muted">${t(rows.length ? 'weightsTap' : 'weightsHow')}</p>${rows.length ? h`<div class="list">${rows.slice(0, 5).map(row)}</div>` : ''}${rows.length > 5 ? h`<details><summary>${t('moreExercises')}</summary><div class="list">${rows.slice(5).map(row)}</div></details>` : ''}</section>`;
}
// One exercise: its line for all time and every day below. Opened from Progress, Plan and the workout
export function exerciseSheet(id) {
  const e = exercise(id) ?? { id, main: [], type: 'reps' }, kind = METRICS[e.type][0], points = daily(id, kind, ''), past = sessions(id).filter(s => s.sets.length).reverse().slice(0, 20), unit = t(UNIT[kind]);
  sheet({
    title: nameOf(e),
    view: () => points.length ? h`${points.length > 1 ? h`<div class="between"><span>${t(`metric-${kind}`)}</span><b class="num">${t('fromToAny', num(change(points).a), num(change(points).b), unit)}</b></div>` : ''}
      ${lineChart({ series: [{ name: t(`metric-${kind}`), color: '--c1', points }], unit, label: `${nameOf(e)}: ${t(`metric-${kind}`)}` })}
      <h3>${t('allResults')}</h3><div class="list">${past.map(s => h`<div class="item"><span class="grow"><b>${showDay(s.date, language(), { day: 'numeric', month: 'long' })}</b><span class="muted num">${s.sets.map((x, n) => h`<span style="white-space:nowrap">${setText(x, e.type === 'practice' ? 'hold' : e.type)}${n < s.sets.length - 1 ? ',' : ''}</span> `)}</span></span></div>`)}</div>` : h`<p class="empty">${t('noDataYet')}</p>`,
  });
}
function skillCard() {
  const levels = PATHS[path].levels, now = levelOf(path), history = levelHistory(path);
  // One line per kind: seconds and reps are never on the same picture
  const id = levels[now], hold = exercise(id).type !== 'reps';
  return h`<section class="card stack"><h2>${t('tab-skills')}</h2>${pills('path', Object.keys(PATHS).map(p => [p, t(`skill-${p}`)]), path, 'four')}
    <p><b>${exName(id)}</b><br><span class="muted">${t('levelOf', now + 1, levels.length)}</span></p>
    ${lineChart({ series: [{ name: t(hold ? 'metric-seconds' : 'metric-reps'), color: '--c3', points: daily(id, hold ? 'seconds' : 'reps') }], unit: t(hold ? 'sec' : 'repsUnit'), label: exName(id) })}
    <button class="soft" data-do="try">${icon(hold ? 'timer' : 'plus')}${t(hold ? 'timeHold' : 'addReps')}</button>
    <details><summary>${t('levelHistory')}</summary><div class="list">${[...history].reverse().map(x => h`<div class="item"><span class="grow"><b>${exName(levels[x.level])}</b><span class="muted">${showDay(x.date, language(), { day: 'numeric', month: 'long', year: 'numeric' })}</span></span><span class="tag">${x.level + 1}</span></div>`)}</div></details></section>`;
}
function calendar(m, done) {
  const first = `${m}-01`, empty = (weekday(first) + 6) % 7, days = [], trained = new Set([...done.map(w => w.date), ...list('try').map(x => x.date)]), now = today();
  for (let d = first; d.startsWith(m); d = addDays(d, 1)) days.push(d);
  return h`<div class="between">${glass('month', 'back', t('monthBefore'), addMonths(m, -1))}<h2>${showDay(first, language(), { month: 'long', year: 'numeric' })}</h2><button class="glass" data-do="month" data-id="${addMonths(m, 1)}" aria-label="${t('monthAfter')}" ${m >= now.slice(0, 7) ? 'disabled' : ''}>${icon('next')}</button></div>
    <div class="month">${Array.from({ length: 7 }, (_, k) => h`<span>${showDay(addDays('2026-02-02', k), language(), { weekday: 'short' })}</span>`)}${Array.from({ length: empty }, () => h`<div></div>`)}${days.map(d => (trained.has(d) ? h`<button class="trained ${d === now ? 'now' : ''}" data-do="day" data-id="${d}" aria-label="${showDay(d, language())}: ${t('trained')}">${Number(d.slice(8))}</button>` : h`<div class="${d === now ? 'now' : ''}">${Number(d.slice(8))}</div>`))}</div>
    <p class="muted">${t('workoutsInMonth', done.filter(w => w.date.startsWith(m)).length)}</p>`;
}
function daySheet(day) {
  const all = finishedWorkouts().filter(w => w.date === day), free = list('try').filter(x => x.date === day);
  sheet({
    title: showDay(day, language(), { weekday: 'long', day: 'numeric', month: 'long' }),
    view: () => h`${all.map(w => h`<section class="card"><div class="between"><h3>${t('dayName', w.name)}</h3><span class="muted">${t('minutes', Math.max(1, Math.round((w.end - w.start) / 60000)))}</span></div>
      <div class="list">${w.items.map(i => ({ ...i, log: i.log.filter(s => s.done) })).filter(i => i.log.length || i.minutes).map(i => h`<div class="item">${thumb(exercise(i.ex) ?? { id: i.ex, main: [] })}<span class="grow"><b>${exName(i.ex, i.name ? { name: i.name } : null)}</b><span class="muted num">${i.log.map((s, n) => h`<span style="white-space:nowrap">${setText(s, i.type)}${n < i.log.length - 1 ? ',' : ''}</span> `)}${i.minutes ? ` · ${t('minutes', Math.round(i.minutes))}` : ''}</span>${i.note ? h`<br><span class="break">${i.note}</span>` : ''}</span></div>`)}</div>
      ${w.records?.length ? h`<p class="muted">${icon('star')} ${w.records.map(r => `${exName(r.ex, r.name ? { name: r.name } : null)}: ${recordText(r)}`).join('; ')}</p>` : ''}<button class="soft" data-do="fix" data-id="${w.id}">${t('fixNumbers')}</button></section>`)}
      ${free.length ? h`<section class="card"><h3>${t('freePractice')}</h3>${free.map(x => h`<p>${exName(PATHS[x.path].levels[x.level])}: ${x.sets.map(s => (s.s ? t('secondsShort', num(s.s)) : t('reps', s.r))).join(', ') || t('minutes', x.minutes)}</p>`)}</section>` : ''}`,
    act(name, el, me) { if (name === 'fix') { me.close(); open(`workout/${encodeURIComponent(el.dataset.id)}`); } },
  });
}
function records(ids) {
  const rows = ids.map(id => [id, best(sessions(id))]).filter(([, b]) => b.weight || b.reps || b.seconds);
  if (!rows.length) return h`<p class="empty">${t('noWorkouts')}</p>`;
  return h`<div class="list">${rows.map(([id, b]) => { const e = exercise(id); return h`<div class="item">${thumb(e ?? { id, main: [] })}<span class="grow"><b>${nameOf(e ?? { id })}</b><span class="muted num">${[b.weight && `${num(b.weight)} ${t('kg')}`, e?.type === 'weight' && b.max && t('maxShort', num(b.max, 1)), e?.type === 'reps' && b.reps && t('reps', b.reps), b.seconds && t('secondsShort', num(b.seconds))].filter(Boolean).join(' · ')}</span></span></div>`; })}</div>`;
}
