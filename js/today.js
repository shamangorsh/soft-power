// Today: which workout, one big Start button
import { dotted } from './dots.js';
import { h, toast } from './ui.js';
import { t, num, exName, language } from './text.js';
import { plan, next, isExtra, openWorkout, startWorkout, lightNow, exerciseOf, targetOf, typeOf, finishedWorkouts, backupDue, profile, changePlan, settings, setSettings, levelOf } from './store.js';
import { PATHS } from './exercises.js';
import { showPath } from './skills.js';
import { dayMinutes, weekSteps } from './planner.js';
import { today, showDay, daysBetween, addDays } from './time.js';
import { wakeSound } from './timer.js';
import { nameOf } from './ui.js';
import { weights } from './body.js';
import { levelUps } from './levels.js';
import { saveBackup } from './settings.js';
import { draw, open } from './app.js';
import petals from './petals.js';

let chosen = null, light = null;
export const goalText = item => {
  const { sets, lo, hi } = targetOf(item), type = typeOf(item);
  return type === 'practice' ? t('minutesRange', lo, hi) : `${sets} × ${t(type === 'hold' ? 'secRange' : 'repRange', lo, hi)}`;
};
export const minutesOf = day => dayMinutes(day.items.filter(exerciseOf).map(i => ({ ...i, ...targetOf(i), side: exerciseOf(i).side })), typeOf);
// Day A = 0, Day B = 1 ... (for the pattern of its box)
const placeOf = (p, name) => { const k = p.days.findIndex(d => d.name === name); return k < 0 ? null : k; };
const longDay = day => showDay(day, language(), { weekday: 'long', day: 'numeric', month: 'long' });

// The big title is drawn with white dots (js/dots.js, css/dots.css)
const dots = root => {
  const box = root.querySelector('.poster'); if (!box) return;
  box.classList.add('dots'); dotted(box.querySelector('h1'), Boolean(box.querySelector('[data-do=start], [data-do=continue]')));
  const row = box.querySelector('.days'), on = row?.querySelector('[aria-pressed=true]'); // many or long names: the row moves sideways to the chosen day
  if (on) row.scrollLeft = on.offsetLeft - (row.clientWidth - on.offsetWidth) / 2;
};
globalThis.addEventListener?.('resize', () => { const page = document.querySelector('#page'); if (page?.querySelector('.poster')) dots(page); });
export default {
  after: dots,
  view() {
    const p = plan(), now = today(), n = next(), running = openWorkout();
    const index = Math.min(chosen ?? n.index ?? 0, Math.max(0, (p?.days.length ?? 1) - 1)), day = p?.days[index];
    const free = n.state !== 'today' && chosen === null && !running;
    const soft = lightNow(); if (!soft) light = null;
    const heavier = readyForHeavy(p);
    const real = day?.items.filter(exerciseOf) ?? [], sets = real.reduce((sum, i) => sum + (typeOf(i) === 'practice' ? 0 : targetOf(i).sets), 0);
    const facts = !running && day && !free && real.length;
    const steps = p ? weekSteps(p, finishedWorkouts().filter(w => !isExtra(w)), now, running && !isExtra(running) ? running : null) : [], weight = weights().at(-1);
    // Everything that the page shows, ready to draw
    const m = {
      title: running ? t('dayName', running.name) : !day ? t('emptyPlan') : free ? t(n.state === 'done' ? 'doneToday' : 'restDay') : t('dayName', day.name),
      text: running ? t('running') : !day ? t('emptyPlanText') : free ? t('nextOn', t('dayName', day.name), daysBetween(now, n.date) === 1 ? t('tomorrow') : longDay(n.date))
        : n.movedFrom && chosen === null ? t('moved', showDay(n.movedFrom, language(), { weekday: 'long' })) : facts ? `${real.length} ${t('exercisesWord', real.length)} · ${sets} ${t('setsWord', sets)} · ≈ ${minutesOf(day)} ${t('min')}` : t('readyToday'),
      button: running ? ['continue', t('continue')] : !day ? ['plan', t('openPlan')] : free ? ['anyway', t('anyway')] : ['start', t('start')],
      date: longDay(now), number: showDay(now, language(), { day: 'numeric' }), weekday: showDay(now, language(), { weekday: 'long' }), month: showDay(now, language(), { day: 'numeric', month: 'long' }).replace(/\d+\s*/, ''),
      days: !running && p?.days.length > 1 ? p.days.map((d, k) => ({ name: t('dayName', d.name), on: k === index && !free })) : [],
      photo: running ? Math.max(0, p?.days.findIndex(d => d.id === running.day) ?? 0) : index,
      skill: (running ?? (free ? null : day))?.skill ?? null,
      week: steps.map((x, k) => ({ ...x, thing: placeOf(p, x.name) ?? k, name: t('dayName', x.name), when: x.date ? showDay(x.date, language(), { weekday: steps.length > 3 ? 'short' : 'long' }) : showDay(x.on, language(), { weekday: 'short', day: 'numeric' }) })), done: steps.filter(x => x.state === 'done').length,
      list: facts ? real.map(i => ({ name: nameOf(exerciseOf(i)), goal: goalText(i) })) : [],
      skills: p ? Object.keys(PATHS).map(path => { const at = levelOf(path) + 1, all = PATHS[path].levels; return { path, name: t(`skill-${path}`), now: exName(all[at - 1]), level: t('levelOf', at, all.length) }; }) : [],
      body: Boolean(p), weight: weight ? num(weight.value) : null, weighed: weight ? longDay(weight.date) : '',
      cards: h`${soft && !running && day && !free ? h`<section class="card"><h3>${t(soft.gap ? 'lightBack' : 'lightFirst', soft.gap)}</h3><p class="muted">${t('lightText')}</p><label class="switch"><span>${t('lightSwitch')}</span><input type="checkbox" data-field="light" ${light !== false ? 'checked' : ''}></label></section>` : ''}
        ${levelUps()}
        ${heavier && h`<section class="card stack"><h3>${t('heavyReady')}</h3><p class="muted">${t('heavyReadyText')}</p><div class="wrap"><button class="soft" data-do="heavy">${t('heavyYes')}</button><button class="soft" data-do="heavy-no">${t('notNow')}</button></div></section>`}`,
      backup: backupDue() ? h`<section class="card stack"><h3>${t('backupTime')}</h3><p class="muted">${t('backupTimeText')}</p><button class="soft" data-do="backup">${t('exportBackup')}</button></section>` : '',
    };
    return petals(m);
  },
  field(name, value) { if (name === 'light') light = value; },
  act(name, el) {
    const n = next(), index = Math.min(chosen ?? n.index ?? 0, Math.max(0, (plan()?.days.length ?? 1) - 1));
    if (name === 'library') open('library');
    if (name === 'settings') open('settings');
    if (['plan', 'progress', 'body', 'skills'].includes(name)) open(name);
    if (name === 'skill') { showPath(el.dataset.id); open('skills'); }
    if (name === 'continue') { wakeSound(); open('workout'); }
    if (name === 'anyway') { chosen = n.index; draw(); }
    if (name === 'choose') { chosen = Number(el.dataset.id); draw(); }
    if (name === 'backup') saveBackup().then(draw);
    if (name === 'heavy-no') { setSettings({ heavyAsked: true }); draw(); }
    if (name === 'heavy') {
      changePlan(p => { p.edited = true; for (const i of p.days.flatMap(d => d.items)) if (HEAVY.includes(i.ex)) Object.assign(i, { lo: 4, hi: 6, rest: Math.max(i.rest, 150) }); });
      setSettings({ heavyAsked: true }); toast(t('planChanged')); draw();
    }
    if (name === 'start') {
      if (!plan().days[index].items.length) return toast(t('emptyDay'));
      wakeSound();
      startWorkout(index, light === false ? null : lightNow());
      chosen = null; light = null;
      open('workout');
    }
  },
};
// Strength is a goal, the start was slow, and 12 workouts are done: ask about heavier weights
const HEAVY = ['squat', 'db-bench', 'bench-press', 'overhead-press', 'rdl', 'deadlift', 'leg-press', 'hip-thrust'];
const readyForHeavy = p => p && !settings().heavyAsked && profile()?.goals?.includes('strength') && p.reasons?.some(r => r[0] === 'heavyLater')
  && finishedWorkouts().filter(w => !w.light).length >= 12 && p.days.some(d => d.items.some(i => HEAVY.includes(i.ex) && i.hi > 6));
