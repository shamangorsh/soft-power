// The workout: one exercise on the screen, big buttons, every set is saved at once
import { h, icon, glass, stepper, readNumber, sheet, ask, toast, picture, thumb, nameOf, art, pills, laptop } from './ui.js';
import { t, num, exTips, exName, language } from './text.js';
import { people, openWorkout, saveWorkout, exercise, get, remove, makeItem, limits, allExercises, sessions, stepOf, rules } from './store.js';
import { alternatives, AREAS } from './exercises.js';
import { WARM as WARM_SKILL } from './programs.js';
import { newRecords, round } from './rules.js';
import { clock, showDay } from './time.js';
import { startRest, addRest, stopRest, restBar, restNow, holdTimer, keepScreen, wakeSound } from './timer.js';
import { levelUps } from './levels.js';
import { exerciseSheet } from './progress.js';
import { dotted } from './dots.js';
import { restOf, photoOf } from './petals.js';
import { draw, drawDock, open } from './app.js';

// A skill workout has its own short warm-up
const warmOf = w => WARM_SKILL[w.skill] ?? WARM;
const WARM = ['wrists', 'shoulders', 'spine', 'hips', 'ankles', 'light'];
// Upside down: the page shows how to come down safely
const UPSIDE = ['chest-wall-handstand', 'toe-pulls', 'short-handstand', 'free-handstand', 'kick-up', 'exit-practice', 'wall-walk'];
let editing = null;                    // the number of the set you opened again
let summary = null;                    // the workout that just ended
let warmed = new Set();
// "Well done!" belongs to one visit: after the back button it must not cover the next workout. (This runs before app.js draws the new page)
addEventListener('hashchange', event => {
  summary = null; editing = null;
  const old = decodeURIComponent(new URL(event.oldURL).hash).match(/^#workout\/(.+)$/), w = old && get(old[1]); if (!w?.end) return;
  if (w.items.some(i => i.log.some(s => !s.done))) { for (const i of w.items) i.log = i.log.filter(s => s.done); keep(w); } // a new set without "Save" is not a result
  setTimeout(() => document.querySelector('.month')?.closest('.card').scrollIntoView({ block: 'center' }), 0); // back to the calendar
});
// Saves the workout. In an old workout the records are counted again
const keep = w => { if (w.end) w.records = recordsOf(w); return saveWorkout(w); };

const current = arg => (arg ? get(arg) : openWorkout());
const itemNow = w => w.items[w.pos];
const doneSets = i => i.log.filter(s => s.done).length;
const activeSet = i => (editing !== null && editing < i.log.length ? editing : i.log.findIndex(s => !s.done));
const finishedItem = i => i.skipped || (i.type === 'practice' ? i.practiced : i.log.length > 0 && i.log.every(s => s.done));
export const setText = (s, type) => (type === 'hold' || type === 'practice' ? `${num(s.s)} ${t('sec')}` : type === 'weight' ? `${num(s.w)}\u00a0${t('kg')}\u00a0×\u00a0${num(s.r)}` : t('reps', s.r ?? 0));
const weightTip = i => i.type === 'weight' && ['more', 'less', 'light', 'back'].includes(i.tip?.kind) ? i.tip : null;
const practiceSeconds = i => Math.min(1800, (i.minutes ?? 0) * 60 + (i.since ? (Date.now() - i.since) / 1000 : 0));

function setRow(i, s, n, active) {
  const old = i.last?.sets[n], last = h`<span class="last">${old ? t('lastTime', setText(old, i.type)) : i.last ? t('lastNoSet') : t('firstTime')}</span>`;
  const tip = weightTip(i), plan = i.type === 'weight' && !s.done && (tip?.weight ?? i.tip?.weight ?? null) !== null ? h`<span class="last">${t('todayWeight', num(tip?.weight ?? i.tip.weight))}</span>` : '';
  if (n !== active) return h`<li class="set ${s.done ? 'done' : ''}"><button class="set-line" data-do="edit" data-id="${n}"><span class="set-no">${s.done ? icon('check') : n + 1}</span><span>${s.done ? h`<b>${setText(s, i.type)}</b>` : h`<b>${i.type === 'weight' ? `${num(s.w)} ${t('kg')} × ${num(s.r)}` : t(i.type === 'hold' ? 'secRange' : 'repRange', i.lo, i.hi)}</b>`}${last}</span><span class="tiny">${s.done ? t('fix') : ''}</span></button></li>`;
  return h`<li class="set now"><div class="set-line"><span class="set-no">${n + 1}</span><span>${last}${plan}</span>${i.log.length > 1 && !s.done && !testing(i) ? h`<button class="link tiny" data-do="cut" data-id="${n}" aria-label="${t('removeSet')}">${t('removeShort')}</button>` : ''}</div>
    <div class="stack">${i.type === 'weight' ? stepper({ id: `w.${n}`, value: s.w, step: stepOf(i.ex), label: t('weight'), unit: t('kg'), big: true }) : ''}
    ${i.type === 'hold' ? stepper({ id: `s.${n}`, value: s.s, step: 1, max: 1800, label: i.side ? t('secondsEach') : t('secondsLabel'), big: true }) : stepper({ id: `r.${n}`, value: s.r, step: 1, max: 200, label: i.side ? t('repsEach') : t('repsLabel'), big: true })}</div></li>`;
}

function finder(i) { // no old weight: light test sets, the app does not guess
  if (i.type !== 'weight' || i.tip?.kind !== 'test' || doneSets(i)) return '';
  return h`<section class="card stack"><h2>${t('findWeight')}</h2><ol class="tips"><li>${t('find1')}</li><li>${t('find2', i.log[0]?.r ?? i.lo)}</li><li>${t('find3', rules().spare)}</li></ol></section>`;
}
const testing = i => i.type === 'weight' && i.tip?.kind === 'test' && !doneSets(i);
function felting(i) {
  if (!testing(i)) return '';
  return h`<section class="card stack"><h2>${t('howFelt')}</h2><div class="stack"><button class="soft" data-do="felt" data-id="easy">${t('feltEasy')}</button><button class="soft" data-do="felt" data-id="right">${t('feltRight', rules().spare)}</button><button class="soft" data-do="felt" data-id="hard">${t('feltHard')}</button></div></section>`;
}
function advice(i) {
  const tip = weightTip(i);
  if (tip && !doneSets(i)) return h`<section class="card today-tip"><div><b>${t('todayTry', num(tip.weight))}</b><p class="tiny">${t(`tip-${tip.kind}`, tip)}</p></div>${i.log.every(s => s.w === tip.weight) ? h`<span class="tag">${icon('check')}${t('used')}</span>` : h`<button class="soft" data-do="use-tip">${t('use')}</button>`}</section>`;
  if (i.type !== 'weight' && i.tip?.kind === 'harder' && !i.path) return h`<section class="card today-tip"><p>${t('tip-harder')}</p></section>`;
  return '';
}
function practice(i, ended) {
  if (ended) return h`<section class="card stack"><h2>${t('practice')}</h2>${stepper({ id: 'm.0', value: Math.round(i.minutes || 0), min: 0, max: 300, label: t('minutesLabel'), big: true })}${i.log.length ? h`<p class="muted">${i.log.map(s => t('secondsShort', num(s.s))).join(', ')}</p>` : ''}</section>`;
  const best = Math.max(0, ...i.log.map(s => s.s ?? 0)), sec = practiceSeconds(i);
  return h`<section class="card stack"><div class="between"><h2>${t('practice')}</h2><span class="muted">${t('minutesRange', i.lo, i.hi)}</span></div>
    <div class="between"><span class="big num" data-practice>${clock(sec)}</span><button class="soft" data-do="practice">${icon(i.since ? 'pause' : 'play')}${t(i.since ? 'pause' : sec ? 'continue' : 'startPractice')}</button></div>
    <button class="soft" data-do="hold">${icon('timer')}${t('timeHold')}</button>
    ${i.log.length ? h`<p class="muted">${t('holdsToday', i.log.map(s => num(s.s)).join(', '), best)}</p>` : ''}
    ${i.last ? h`<p class="muted">${t('lastTime', t('secondsShort', Math.max(...i.last.sets.map(s => s.s ?? 0))))}</p>` : ''}
    ${['wrist-prep', 'plank'].includes(i.ex) ? '' : h`<button class="link" data-do="exit">${t('safeExit')}</button>`}</section>`;
}
function warmUp(w) {
  return h`<section class="move">${art('warm-up')}<h1>${t('warmUp')}</h1><p>${t('warmText')}</p></section>
    <section class="card checks">${warmOf(w).map(x => h`<label><input type="checkbox" data-field="warm.${x}" ${warmed.has(x) ? 'checked' : ''}><span><b>${t(`warm-${x}`)}</b><br><span class="muted">${t(`warm-${x}-how`)}</span></span></label>`)}</section>`;
}

export default {
  frame: 'with-dock',
  after(root) {
    dotted(root.querySelector('.cheer h1'));
    const photo = root.querySelector('.move > .art'); if (photo) root.style.setProperty('--photo', `url("${photo.src}")`); // the wall above the photo is made from the same photo
  },
  shown: () => showSet(),
  view(arg) {
    if (summary) return summaryView(summary);
    const w = current(arg);
    if (!w) return h`<header class="top">${glass('leave', 'back', t('back'))}</header><section class="empty">${t('noWorkout')}</section>`;
    if (!w.end) keepScreen(true);
    if (w.pos >= w.items.length) w.pos = w.items.length - 1;
    const i = itemNow(w);
    const top = h`<header class="top">${glass('leave', 'back', t('back'))}<button class="title-pill" data-do="all">${t('dayName', w.name)}${w.end ? ` · ${showDay(w.date, language())}` : i ? ` · ${w.pos + 1}/${w.items.length}` : ''}</button>${laptop.matches ? h`<button class="glass finish" data-do="finish">${icon('check')}${t('finish')}</button>` : glass('finish', 'check', t('finish'))}</header>
      <div class="steps" aria-hidden="true">${w.items.map((x, n) => h`<i class="${n === w.pos ? 'now' : finishedItem(x) ? 'done' : ''}"></i>`)}</div>`;
    if (!i) return h`${top}${warmUp(w)}`;
    const e = exercise(i.ex) ?? { id: i.ex, main: [], own: true, name: i.name ?? i.ex, tips: [] }, active = activeSet(i);
    const few = i.skipped || i.type === 'practice' || testing(i); // here "Skip" takes the place of "Add a set"
    const tips = exTips(e.id, e.own ? e : null).slice(0, 3);
    const askForm = i.path && i.type === 'reps' && i.log.length >= 3 && i.log.every(s => s.done && s.r >= i.hi);
    return h`${top}
      <section class="move">${picture(e)}<div class="stack"><h1 class="break">${nameOf(e)}</h1><div class="wrap"><span class="tag">${i.type === 'practice' ? t('minutesRange', i.lo, i.hi) : `${i.log.length} × ${t(i.type === 'hold' ? 'secRange' : 'repRange', i.lo, i.hi)}`}</span>${i.rest ? h`<span class="tag">${icon('timer')}${clock(i.rest)}</span>` : ''}${i.side ? h`<span class="tag">${t('eachSide')}</span>` : ''}${w.light ? h`<span class="tag">${t('lightTag')}</span>` : ''}${i.last ? h`<button class="tag" data-do="history">${icon('progress')}${t('showProgress')}</button>` : ''}</div></div>
        ${tips.length ? h`<details ${doneSets(i) || i.last ? '' : 'open'}><summary>${t('howTo')}</summary><ul class="tips">${tips.map(x => h`<li>${x}</li>`)}</ul></details>` : ''}</section>
      ${i.pain ? h`<section class="card"><h2>${t('painStop')}</h2><p class="muted">${t('painDoctor')}</p></section>` : ''}
      ${i.skipped ? h`<section class="card stack"><p>${t('skipped')}</p><button class="soft" data-do="unskip">${t('unskip')}</button></section>` : h`
        ${finder(i)}${advice(i)}
        ${i.type === 'practice' ? practice(i, w.end) : h`<ol class="sets">${i.log.map((s, n) => (testing(i) && n !== active ? '' : setRow(i, s, n, active)))}</ol>${felting(i)}`}
        ${askForm ? h`<section class="card"><h2>${t('goodForm')}</h2>${pills('form', [['yes', t('formYes')], ['no', t('formNo')]], i.form === true ? 'yes' : i.form === false ? 'no' : '')}</section>` : ''}
        ${i.type === 'hold' || i.type === 'reps' || i.type === 'weight' ? h`<p class="muted">${i.type === 'hold' ? t('spareHold') : t('spare', rules().spare)}</p>` : ''}`}
      ${UPSIDE.includes(i.ex) && i.type !== 'practice' && !i.skipped ? h`<button class="link" data-do="exit">${t('safeExit')}</button>` : ''}
      ${i.note ? h`<section class="card"><h2>${t('note')}</h2><p class="break">${i.note}</p></section>` : ''}
      <div class="tools"><button data-do="replace">${icon('swap')}${t('replace')}</button><button data-do="note">${icon('note')}${t('note')}</button><button data-do="${few ? 'skip' : 'add'}">${icon(few ? 'skip' : 'plus')}${t(few ? 'skip' : 'addSet')}</button><button data-do="hurts">${icon('care')}${t('hurts')}</button></div>
      ${few ? '' : h`<button class="link" data-do="skip">${t('skipExercise')}</button>`}`;
  },
  dock(arg) {
    if (summary) return h`<button class="main" data-do="close-summary">${t('done')}</button>`;
    const w = current(arg);
    if (!w) return '';
    const i = itemNow(w), rest = w.end ? '' : restBar();
    if (!i) return h`<button class="main" data-do="next">${t('warmDone')}</button>`;
    const last = w.pos >= w.items.length - 1, active = activeSet(i);
    if (w.end) return h`<div class="row"><button class="soft grow" data-do="prev" ${w.pos <= 0 ? 'disabled' : ''}>${t('back')}</button>${active >= 0 ? h`<button class="main" data-do="set">${t('save')}</button>` : ''}<button class="soft grow" data-do="next" ${last ? 'disabled' : ''}>${t('next')}</button></div>`;
    if (i.type === 'practice' && !i.practiced && !i.skipped) return h`${rest}<button class="main" data-do="practice-done">${icon('check')}${t('practiceDone')}</button>`;
    if (!i.skipped && active >= 0) return h`${rest}${i.type === 'hold' && !i.log[active].s ? h`<button class="main" data-do="hold">${icon('timer')}${t('startHold')}</button>` : h`<button class="main" data-do="set">${icon('check')}${i.log[active].done ? t('save') : t('finishSet', active + 1)}</button>`}`;
    const open0 = w.items.findIndex((x, n) => n > w.pos && !finishedItem(x)), other = open0 >= 0 ? open0 : w.items.findIndex(x => !finishedItem(x));
    return h`${rest}${other >= 0 ? h`<button class="main" data-do="go" data-id="${other}">${t('nextIs', nameOf(exercise(w.items[other].ex) ?? { id: w.items[other].ex, main: [] }))}</button>` : h`<button class="main" data-do="finish">${t('finishWorkout')}</button>`}`;
  },
  tick(over) {
    if (over) { drawDock(); return; }
    const r = restNow(), box = document.querySelector('[data-rest]');
    if (box && r) { box.textContent = clock(Math.max(0, r.left)); box.closest('.rest').style.setProperty('--part', r.left <= 0 ? 1 : r.left / r.total); } else if (box) drawDock();
    const p = document.querySelector('[data-practice]'), w = openWorkout();
    if (p && w && itemNow(w)?.since) p.textContent = clock(practiceSeconds(itemNow(w)));
  },
  field(name, value) {
    const [what, n] = name.split('.');
    if (what === 'warm') { if (value) warmed.add(n); else warmed.delete(n); return; }
    const w = current(argNow()), i = itemNow(w), s = i.log[Number(n)], v = readNumber(value);
    if (v > MOST[what]) { toast(t('checkNumber')); return draw(); } // a typing mistake, for example 4750 kg
    if (what === 'm') { i.minutes = Math.round(v ?? 0); return keep(w); }
    if (what === 'w') { // a new weight also goes to the next open sets
      const old = s.w; s.w = v;
      if (!s.done) i.log.forEach((x, k) => { if (k > Number(n) && !x.done && (x.w === old || x.w === null)) x.w = v; });
    } else s[what] = v === null ? null : Math.round(v);
    keep(w);
    if (what === 's') setTimeout(drawDock, 300); // later: the button under your finger must stay the same button
    if (what === 'w') refresh(i);
  },
  act(name, el, arg) {
    const id = el.dataset.id, w = current(arg);
    if (name === 'leave') { editing = null; return open(arg ? 'progress' : 'today'); }
    if (name === 'close-summary') { summary = null; return open('today'); }
    if (name === 'rest-less') { addRest(-15); return drawDock(); }
    if (name === 'rest-more') { addRest(15); return drawDock(); }
    if (name === 'rest-skip') { stopRest(); return drawDock(); }
    if (!w) return;
    const i = itemNow(w), move = n => { if (i?.since) stopPractice(i); w.pos = n; editing = null; saveWorkout(w); scrollTo(0, 0); };
    wakeSound();
    if (name === 'hold' && i?.type === 'hold' && i.log[activeSet(i)]?.s) name = 'set'; // the seconds are typed already
    if (name === 'next') move(Math.min(w.items.length - 1, w.pos + 1));
    if (name === 'prev') move(Math.max(0, w.pos - 1));
    if (name === 'go') move(Number(id));
    if (name === 'all') return allSheet(w, move);
    if (name === 'edit') editing = editing === Number(id) ? null : Number(id);
    if (name === 'set') {
      const n = activeSet(i), s = i.log[n];
      if (i.type === 'weight' && s.w === null) { if (laptop.matches) document.querySelector('.set.now [data-field^="w."]')?.focus(); return toast(t('needWeight')); }
      if (i.type === 'hold' ? !s.s : !s.r) return toast(t('needNumber'));
      const fresh = !s.done;
      s.done = true; s.at ??= Date.now(); editing = null;
      if (i.tip?.kind === 'test') i.tip = { kind: 'found', weight: s.w };
      if (fresh && !w.end && i.rest) startRest(i.rest);
    }
    if (name === 'cut') { i.log.splice(Number(id), 1); editing = null; toast(t('setRemoved')); }
    if (name === 'add') { const s = i.log.at(-1); i.log.push({ w: s?.w ?? null, r: s?.r ?? i.lo, s: null, done: false }); editing = null; }
    if (name === 'use-tip') for (const s of i.log) if (!s.done) s.w = i.tip.weight;
    if (name === 'form') i.form = id === 'yes';
    if (name === 'felt') return felt(w, i, id);
    if (name === 'hold') return holdNow(w, i);
    if (name === 'practice') { if (i.since) stopPractice(i); else i.since = Date.now(); }
    if (name === 'practice-done') { stopPractice(i); if (!i.minutes && !i.log.length) return minutesSheet(w, i); i.practiced = true; }
    if (name === 'exit') return exitSheet();
    if (name === 'history') return exerciseSheet(i.ex);
    if (name === 'note') return noteSheet(w, i);
    if (name === 'skip') { stopPractice(i); i.skipped = true; }
    if (name === 'unskip') { i.skipped = false; i.pain = null; }
    if (name === 'replace') return replaceSheet(w, i);
    if (name === 'hurts') return painSheet(w, i);
    if (name === 'finish') return finish(w);
    keep(w); draw();
    if (['next', 'prev', 'go', 'set', 'unskip', 'edit', 'add', 'cut'].includes(name)) showSet();
  },
};
const MOST = { w: 999, r: 200, s: 1800, m: 300 };
// The numbers of this set must be on the screen, above the big button
function showSet() {
  const set = document.querySelector('.set.now') ?? document.querySelector('[data-do=form]')?.closest('.card'), dock = document.querySelector('#dock'); if (!set || dock.hidden) return;
  const w = current(argNow()); if (!w || summary || testing(itemNow(w) ?? {})) return; // the first time: read the help from the top
  const box = set.getBoundingClientRect(), hidden = box.bottom - dock.getBoundingClientRect().top;
  if (hidden > 0) scrollBy(0, Math.min(hidden, box.top - 8));
}
const argNow = () => { const [, a] = location.hash.slice(1).split('/'); return a ? decodeURIComponent(a) : null; };
// The weight changed: show it in the other sets too, but do not touch the buttons under your finger
function refresh(i) {
  const active = activeSet(i);
  document.querySelectorAll('.sets > li').forEach((li, n) => { if (n !== active) li.outerHTML = setRow(i, i.log[n], n, active); });
  const tip = document.querySelector('.today-tip');
  if (tip) tip.outerHTML = advice(i);
}
function stopPractice(i) { if (!i?.since) return; i.minutes = round(practiceSeconds(i) / 60, 2); i.since = null; }

function felt(w, i, how) {
  const now = i.log[0].w, step = stepOf(i.ex);
  if (now === null) return toast(t('needWeight'));
  if (how === 'right') { i.tip = { kind: 'found', weight: now }; for (const s of i.log) s.w = now; toast(t('foundWeight', num(now))); }
  else { const next = Math.max(0, round(now + (how === 'easy' ? step : -step))); for (const s of i.log) s.w = next; startRest(60); toast(t(how === 'easy' ? 'tryMore' : 'tryLess', num(next))); }
  saveWorkout(w); draw();
}
async function holdNow(w, i) {
  const n = activeSet(i);
  const sec = await holdTimer({ title: nameOf(exercise(i.ex)), goal: i.type === 'hold' ? i.hi : 0, side: i.side });
  if (!sec) return;
  if (i.type === 'practice') i.log.push({ w: null, r: null, s: sec, done: true, at: Date.now() });
  else { Object.assign(i.log[n], { s: sec, done: true, at: Date.now() }); editing = null; if (!w.end && i.rest) startRest(i.rest); }
  keep(w); draw(); showSet();
}

// ---------- sheets ----------
function allSheet(w, move) {
  sheet({
    title: t('dayName', w.name),
    view: () => h`<div class="list">${w.end ? '' : h`<button class="item" data-do="jump" data-id="-1"><span class="set-no">${icon('today')}</span><b>${t('warmUp')}</b></button>`}${w.items.map((i, n) => h`<button class="item" data-do="jump" data-id="${n}">${thumb(exercise(i.ex) ?? { id: i.ex, main: [] })}<span class="grow"><b>${exName(i.ex, i.name ? { name: i.name } : exercise(i.ex)?.own ? exercise(i.ex) : null)}</b><span class="muted">${i.skipped ? t('skippedShort') : i.type === 'practice' ? t('minutes', round(i.minutes || 0, 0)) : t('setsOf', doneSets(i), i.log.length)}</span></span>${finishedItem(i) && !i.skipped ? icon('check') : ''}</button>`)}</div>
      <button class="soft danger" data-do="delete">${icon('trash')}${t('deleteWorkout')}</button>`,
    async act(name, el, me) {
      me.close();
      if (name === 'jump') { move(Number(el.dataset.id)); draw(); showSet(); }
      if (name === 'delete' && await ask(t('deleteWorkout'), t('deleteWorkoutText'), t('delete'))) { stopRest(); keepScreen(false); remove(w.id); open(w.end ? 'progress' : 'today'); }
    },
  });
}
function noteSheet(w, i) {
  let text = i.note ?? '';
  sheet({
    form: true, title: t('note'), view: () => h`<label class="field">${t('noteFor', nameOf(exercise(i.ex)))}<textarea data-field="note" data-live maxlength="600">${text}</textarea></label><button class="main" data-do="save">${t('save')}</button>`,
    input: (_, value) => { text = value; }, act(_, __, me) { i.note = text.trim(); saveWorkout(w); me.close(); draw(); },
  });
}
// Practice without the timer: you say how long it was
function minutesSheet(w, i) {
  let n = i.lo;
  sheet({
    form: true, title: t('howLong'), view: () => h`${stepper({ id: 'n', value: n, min: 1, max: 120, label: t('minutesLabel'), big: true })}<button class="main" data-do="save">${t('save')}</button>`,
    input: (_, value) => { n = readNumber(value); }, act(_, __, me) { if (!n) return toast(t('needNumber')); i.minutes = Math.round(n); i.practiced = true; saveWorkout(w); me.close(); draw(); },
  });
}
export function exitSheet() {
  sheet({ title: t('safeExit'), view: () => h`<div class="card">${art('handstand-exit')}</div><ol class="tips">${t('exitSteps').map(x => h`<li>${x}</li>`)}</ol>` });
}
function replaceSheet(w, i, pain = null) {
  const e = exercise(i.ex), who = limits();
  const others = alternatives(e, { ...who, pain: pain ? [...who.pain, pain] : who.pain }, allExercises()).filter(x => !w.items.some(y => y.ex === x.id)).slice(0, 10);
  sheet({
    title: t('replace'),
    view: () => h`<p class="muted">${t('replaceText')}</p>${others.length ? h`<div class="list">${others.map(x => h`<button class="item" data-do="take" data-id="${x.id}">${thumb(x)}<span class="grow"><b>${nameOf(x)}</b><span class="muted">${x.main.map(m => t(`muscle-${m}`)).join(', ')} · ${t(`level-${x.level}`)}</span></span>${icon('next')}</button>`)}</div>` : h`<p class="empty">${t('noOther')}</p>`}`,
    act(name, el, me) { if (name === 'take') { me.close(); swap(w, i, el.dataset.id); } },
  });
}
function swap(w, i, id) {
  const e = exercise(id), hold = e.type === 'hold', same = e.type === i.type;
  const fresh = makeItem({ ex: id, sets: Math.max(1, i.type === 'practice' ? 3 : i.log.length - doneSets(i)), lo: same ? i.lo : hold ? 20 : 8, hi: same ? i.hi : hold ? 40 : 12, rest: i.rest || 75 }, null);
  const at = w.items.indexOf(i);
  stopPractice(i);
  if (doneSets(i) || i.pain || i.minutes) { const some = doneSets(i); if (some) i.log = i.log.filter(s => s.done); i.skipped = !some && !i.minutes; if (i.type === 'practice') i.practiced = true; w.items.splice(at + 1, 0, fresh); w.pos = at + 1; } else w.items.splice(at, 1, fresh);
  editing = null; saveWorkout(w); scrollTo(0, 0); draw(); showSet();
}
function painSheet(w, i) {
  sheet({
    title: t('painStop'),
    view: () => h`<p class="say">${t('painDoctor')}</p><h3>${t('painWhere')}</h3><div class="pills">${AREAS.map(a => h`<button class="pill" data-do="area" data-id="${a}">${t(`area-${a}`)}</button>`)}</div><button class="soft" data-do="stop">${t('painSkip')}</button>`,
    act(name, el, me) {
      i.pain = name === 'area' ? el.dataset.id : 'other';
      i.skipped = true; // stop now, also when you look at other exercises
      stopPractice(i); stopRest(); saveWorkout(w); me.close(); draw();
      if (name === 'area') replaceSheet(w, i, el.dataset.id);
    },
  });
}

// ---------- the end ----------
// The records of a workout, compared only with the workouts before it
function recordsOf(w) {
  const older = s => s.date < w.date || (s.date === w.date && s.at < w.end);
  return w.items.flatMap(i => newRecords({ sets: i.log.filter(s => s.done) }, sessions(i.ex).filter(older), i.type).map(r => ({ ex: i.ex, name: i.name, ...r })));
}
async function finish(w) {
  if (w.end) { editing = null; toast(t('saved')); return open('progress'); }
  const left = w.items.filter(i => !i.skipped && i.type !== 'practice').reduce((n, i) => n + i.log.filter(s => !s.done).length, 0);
  const any = w.items.some(i => doneSets(i) || i.minutes || i.since);
  if (!any) { if (await ask(t('nothingDone'), t('nothingDoneText'), t('delete'), t('goOn'))) { stopRest(); keepScreen(false); remove(w.id); open('today'); } return; }
  if (left && !await ask(t('finishWorkout'), t('setsLeft', left), t('finish'), t('goOn'))) return;
  for (const i of w.items) { stopPractice(i); i.log = i.log.filter(s => s.done); if (!i.log.length && !i.minutes) i.skipped = true; }
  // Forgot to press "Finish"? Then the workout ended with the last set
  const lastAt = Math.max(w.start, ...w.items.flatMap(i => i.log.map(s => s.at ?? 0)));
  w.end = Date.now() - lastAt > 3 * 3600000 ? lastAt : Date.now();
  w.records = recordsOf(w);
  stopRest(); keepScreen(false); warmed = new Set(); editing = null;
  await saveWorkout(w);
  summary = w; draw(); scrollTo(0, 0);
}
export const recordText = r => t(`record-${r.kind}`, num(r.value, 1));
function summaryView(w) {
  const count = w.items.reduce((n, i) => n + i.log.length, 0), kg = w.items.reduce((n, i) => n + (i.type === 'weight' ? i.log.reduce((m, s) => m + (s.w ?? 0) * (s.r ?? 0) * (i.side ? 2 : 1), 0) : 0), 0);
  return h`<section class="cheer"><img src="${photoOf(people() === 'woman' ? `poster-rest-${restOf()}-far` : 'shadow-man')}" alt=""><h1>${t('wellDone')}</h1><p>${t('dayName', w.name)} · ${showDay(w.date, language())}</p></section>
    <div class="pair"><section class="card"><span>${t('time')}</span><span class="big">${num(Math.max(1, Math.round((w.end - w.start) / 60000)))}<small>${t('min')}</small></span></section><section class="card"><span>${t('setsDone')}</span><span class="big">${num(count)}</span></section></div>
    ${kg ? h`<section class="card between"><span>${t('volume')}</span><b class="num">${num(kg, 0)} ${t('kg')}</b></section>` : ''}
    <section class="card"><h2>${t('newRecords')}</h2>${w.records.length ? h`<div class="list">${[...new Set(w.records.map(r => r.ex))].map(ex => { const all = w.records.filter(r => r.ex === ex); return h`<div class="item">${icon('star')}<span class="grow"><b>${exName(ex, all[0].name ? { name: all[0].name } : null)}</b>${all.map(r => h`<span class="muted">${recordText(r)}</span>`)}</span></div>`; })}</div>` : h`<p class="muted">${t('noRecords')}</p>`}</section>${levelUps()}`;
}
