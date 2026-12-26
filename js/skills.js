// Calisthenics: one path for each skill, with the level now, the best result and the next step
import { h, icon, glass, pills, sheet, toast, laptop, picture, nameOf, thumb, stepper, readNumber, ask } from './ui.js';
import { t, num, exName, exTips } from './text.js';
import { PATHS, usable } from './exercises.js';
import { startSkill, skillWorkout, skillDone, openWorkout, limits, plan, changePlan, exerciseOf, levelOf, setLevel, progressOf, sessions, exercise, put, remove, rules, setSettings, settings, list } from './store.js';
import { best, pathTarget, RULES, round } from './rules.js';
import { newId } from './planner.js';
import { PER_WEEK } from './programs.js';
import { goalText, minutesOf } from './today.js';
import { today } from './time.js';
import { photoOf } from './petals.js';
import { lineChart } from './chart.js';
import { daily } from './progress.js';
import { holdTimer, wakeSound } from './timer.js';
import { levelUps } from './levels.js';
import { exitSheet } from './workout.js';
import { showExercise } from './library.js';
import { draw, open } from './app.js';

let path = 'pull';
export const showPath = p => { path = p; };
const goalOf = (p, level) => {
  const e = exercise(PATHS[p].levels[level]), r = rules();
  if (p === 'handstand') return level === 0 ? t('needWorkouts', r.hand[0]) : t('needHold', r.hand[level]);
  const g = pathTarget(p, e.type, r);
  return e.type === 'hold' ? t('needHolds', g.hi, r.holdTimes) : t('needReps', g.hi, r.repTimes);
};
const bestText = (p, id) => {
  const b = best(sessions(id));
  return p === 'handstand' || exercise(id).type === 'hold' ? (b.seconds ? t('secondsShort', num(b.seconds)) : '–') : b.reps ? t('reps', b.reps) : '–';
};
export const practiceMinutes = () => round(PATHS.handstand.levels.flatMap(id => sessions(id)).reduce((n, s) => n + s.minutes, 0), 0);

export default {
  view() {
    const levels = PATHS[path].levels, now = levelOf(path), e = exercise(levels[now]), p = progressOf(path), next = levels[now + 1];
    return h`<header class="top"><span></span><div class="title-pill">${t('tab-skills')}</div>${glass('rules', 'gear', t('pathRules'))}</header>
      ${pills('path', Object.keys(PATHS).map(x => [x, t(`skill-${x}`)]), path, 'four')}
      ${levelUps(path)}
      ${fullWorkout(path, logCard(path))}
      <section class="card" data-side="right"><p class="tiny">${t('levelOf', now + 1, levels.length)}</p><h1>${nameOf(e)}</h1>${picture(e)}
        <div class="between"><div><p class="tiny">${t('bestResult')}</p><b class="big">${bestText(path, e.id)}</b></div>${path === 'handstand' ? h`<div style="text-align:right"><p class="tiny">${t('practiceTotal')}</p><b class="big">${num(practiceMinutes())}<small>${t('min')}</small></b></div>` : ''}</div></section>
      <section class="card stack" data-side="right"><h2>${next ? t('forNext', exName(next)) : t('lastLevel')}</h2><p>${goalOf(path, now)}</p>${p.last && path !== 'handstand' ? '' : h`<div class="meter"><i style="width:${Math.min(100, p.have / p.need * 100)}%"></i></div><p class="muted num">${t(`have-${p.unit}`, num(p.have), num(p.need))}</p>`}</section>
      <section class="card" data-side="right"><h2>${t('howTo')}</h2><ul class="tips">${exTips(e.id).map(x => h`<li>${x}</li>`)}</ul></section>
      <section class="card" data-side="right"><h2>${t('path')}</h2><div class="path">${levels.map((id, n) => h`<button class="${n < now ? 'past' : n === now ? 'now' : ''}" data-do="level" data-id="${n}"><i></i><span>${exName(id)}</span><span class="muted num">${bestText(path, id)}</span></button>`)}</div><p class="muted">${t('pathText')}</p></section>
      <section class="card"><h2>${t('helpers')}</h2><p class="muted">${t(`helpers-${path}`)}</p><div class="list">${PATHS[path].helpers.map(id => h`<button class="item" data-do="show" data-id="${id}">${thumb(exercise(id))}<b class="grow">${exName(id)}</b>${icon('next')}</button>`)}</div></section>
      ${free(path)}`;
  },
  async act(name, el) {
    const id = el.dataset.id, level = levelOf(path), e = exercise(PATHS[path].levels[level]);
    if (name === 'path') { path = id; draw(); }
    if (name === 'start-skill') {
      if (openWorkout()) { toast(t('otherOpen')); return open('workout'); }
      wakeSound(); startSkill(path); open('workout');
    }
    if (name === 'to-plan') { const items = skillWorkout(path); changePlan(p => { p.edited = true; p.days.push({ id: newId('d'), name: `skill:${path}`, skill: path, items }); }); toast(t('addedToPlan')); draw(); }
    if (name === 'rules') pathRules();
    if (name === 'show') showExercise(id);
    if (name === 'exit') exitSheet();
    if (name === 'level') levelSheet(Number(id));
    if (name === 'try') tryNow(path);
    if (name === 'minutes') numberSheet(t('addPractice'), t('minutesLabel'), 5, n => save(path, level, { sets: [], minutes: n }));
    if (name === 'delete-try' && await ask(t('delete'), t('deleteTry'), t('delete'))) { remove(id); draw(); }
  },
};
// "Today": write down what you did outside a workout, and see the line at once. Also used on the Progress page
export async function tryNow(p) {
  const level = levelOf(p), e = exercise(PATHS[p].levels[level]);
  if (e.type === 'reps') return numberSheet(nameOf(e), t('repsLabel'), sessions(e.id).flatMap(s => s.sets).at(-1)?.r ?? 5, n => save(p, level, { sets: [{ w: null, r: n, s: null }] }));
  const s = await holdTimer({ title: nameOf(e), goal: p === 'handstand' ? (level ? rules().hand[level] : 0) : rules().holdHi });
  if (s) { save(p, level, { sets: [{ w: null, r: null, s }] }); toast(t('saved')); }
  draw();
}
function logCard(p) {
  const e = exercise(PATHS[p].levels[levelOf(p)]), reps = e.type === 'reps', sets = sessions(e.id).filter(s => s.date === today()).flatMap(s => s.sets), points = daily(e.id, reps ? 'reps' : 'seconds', '');
  const list = sets.map(s => num(reps ? s.r : s.s)).join(', ');
  return h`<section class="card stack log"><h2>${t('logTitle')}</h2><p><b>${nameOf(e)}</b><br><span class="muted">${list ? t(reps ? 'logReps' : 'logSeconds', list) : t('logNone')}</span></p>
    <button class="main" data-do="try">${icon(reps ? 'plus' : 'timer')}${t(reps ? 'addReps' : 'timeHold')}</button>${p === 'handstand' ? h`<button class="soft" data-do="minutes">${t('addPractice')}</button><button class="soft" data-do="exit">${icon('care')}${t('safeExit')}</button>` : ''}
    ${points.length === 1 ? h`<p class="muted">${t('logLater')}</p>` : points.length ? h`<h3>${t('logProgress')}</h3>${lineChart({ series: [{ name: t(reps ? 'metric-reps' : 'metric-seconds'), color: '--c3', points }], unit: t(reps ? 'repsUnit' : 'sec'), label: nameOf(e) })}` : ''}</section>`;
}
// The whole workout for this skill, made for the level now
function fullWorkout(p, log) {
  const items = skillWorkout(p), done = skillDone(p), photo = laptop.matches ? h`<img src="${photoOf(`poster-day-${p}`)}" alt="" width="3300" height="1200">` : h`<img src="img/petals/full-${p}.jpg" alt="" width="900" height="1500">`;
  if (!items) return h`<section class="skill-hero for-${p}">${photo}<div class="skill-words"><p class="over">${t('fullWorkout')}</p><h1>${t('skillName', p)}</h1></div></section>
      <section class="card"><p>${t(usable(exercise(PATHS[p].levels[levelOf(p)]), { ...limits(), pain: [] }) ? 'skillNoBody' : 'skillNoBar')}</p></section>${log}`;
  const inPlan = plan()?.days.some(d => d.skill === p);
  return h`<section class="skill-hero for-${p}">${photo}<div class="skill-words"><p class="over">${t('fullWorkout')}</p><h1>${t('skillName', p)}</h1><p>${t('skillFacts', items.length, minutesOf({ items }))}</p></div>
      <button class="milk" data-do="start-skill">${t('start')}</button></section>
    ${log}
    <section class="card program"><p>${t(`full-${p}`)}</p><p class="muted">${t('perWeek', PER_WEEK)}<br>${t('skillWeek', done)}</p>
      <ol class="list">${items.map(i => { const e = exerciseOf(i); return h`<li><button class="item" data-do="show" data-id="${e.id}">${thumb(e)}<span class="grow"><b class="break">${nameOf(e)}</b><span class="muted num">${goalText(i)}${i.path ? ` · ${t('yourSkill')}` : ''}</span></span>${icon('next')}</button></li>`; })}</ol>
      ${inPlan ? h`<p class="tag">${icon('check')}${t('inPlan')}</p>` : h`<button class="soft" data-do="to-plan">${icon('plus')}${t('toPlan')}</button>`}</section>`;
}
const save = (path, level, more) => { const id = newId('t'); put(id, 'try', { id, path, level, date: today(), at: Date.now(), minutes: 0, ...more }); };
function free(p) { // free practice, the newest first
  const all = list('try').filter(x => x.path === p).sort((a, b) => b.at - a.at).slice(0, 6);
  return all.length ? h`<section class="card" data-side="right"><h2>${t('freePractice')}</h2><div class="list">${all.map(x => h`<div class="item"><span class="grow"><b>${exName(PATHS[p].levels[x.level])}</b><span class="muted">${x.date.split('-').reverse().join('.')} · ${x.sets.map(s => (s.s ? t('secondsShort', num(s.s)) : t('reps', s.r))).join(', ') || t('minutes', x.minutes)}</span></span><button class="glass" data-do="delete-try" data-id="${x.id}" aria-label="${t('delete')}">${icon('trash')}</button></div>`)}</div></section>` : '';
}
function numberSheet(title, label, value, done) {
  let n = value;
  sheet({ form: true, title, view: () => h`${stepper({ id: 'n', value: n, min: 1, max: 600, label, big: true })}<button class="main" data-do="save">${t('save')}</button>`, input(_, v) { n = readNumber(v); }, act(_, __, me) { if (!n) return; done(Math.round(n)); me.close(); toast(t('saved')); draw(); } });
}
function levelSheet(n) {
  const id = PATHS[path].levels[n], e = exercise(id), now = levelOf(path);
  sheet({
    title: nameOf(e), view: () => h`<section class="card">${picture(e)}<ul class="tips">${exTips(id).map(x => h`<li>${x}</li>`)}</ul></section><p><b>${t('goal')}:</b> ${goalOf(path, n)}</p><p class="muted">${t('bestResult')}: ${bestText(path, id)}</p>${n === now ? h`<p class="tag">${t('youAreHere')}</p>` : h`<button class="main" data-do="here">${t('setLevel')}</button><p class="muted">${t('setLevelText')}</p>`}`,
    act(_, __, me) { setLevel(path, n); me.close(); toast(t('levelNow', nameOf(e))); draw(); },
  });
}
function pathRules() {
  const LIST = { pull: ['repsLo', 'repsHi', 'repTimes'], push: ['pushLo', 'pushHi', 'repTimes'], lsit: ['holdLo', 'holdHi', 'holdTimes'], handstand: ['handLo', 'handHi'] }[path];
  sheet({
    title: t('pathRules'),
    view: () => h`${LIST.map(k => h`<p class="muted">${t(`rule-${k}`)}</p>${stepper({ id: k, value: rules()[k], step: k.startsWith('hold') && k !== 'holdTimes' ? 5 : 1, min: 1, max: 300, label: t(`rule-${k}-short`) })}`)}
      ${path === 'handstand' ? PATHS.handstand.levels.map((id, n) => stepper({ id: `hand.${n}`, value: rules().hand[n], step: n ? 5 : 1, min: 1, max: 600, label: exName(id), unit: n ? t('sec') : t('workoutsUnit') })) : ''}<button class="soft" data-do="reset">${t('rulesReset')}</button><button class="link" data-do="all">${t('trainingRules')}</button>`,
    input(k, v, me) {
      const n = Math.max(1, Math.round(readNumber(v) ?? 1)), own = { ...settings().rules };
      if (k.startsWith('hand.')) own.hand = rules().hand.map((x, i) => (i === Number(k.slice(5)) ? n : x)); else own[k] = n;
      for (const [lo, hi] of [['repsLo', 'repsHi'], ['pushLo', 'pushHi'], ['holdLo', 'holdHi'], ['handLo', 'handHi']]) { const a = own[lo] ?? RULES[lo], b = own[hi] ?? RULES[hi]; if (a > b) own[k === lo ? hi : lo] = k === lo ? a : b; }
      setSettings({ rules: own });
      for (const x of LIST) me.box.querySelector(`[data-field=${x}]`).value = num(rules()[x]);
    },
    act(name, _, me) { if (name === 'reset') { const own = { ...settings().rules }; for (const k of [...LIST, 'hand']) delete own[k]; setSettings({ rules: own }); me.draw(); } if (name === 'all') { me.close(); open('settings'); } },
    closed: draw,
  });
}
