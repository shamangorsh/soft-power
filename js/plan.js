// The plan editor. Your changes always win: the app only suggests.
import { h, icon, glass, stepper, readNumber, sheet, ask, toast, hideToast, thumb, nameOf } from './ui.js';
import { t, language, num } from './text.js';
import { rules, skillWorkout, plan, changePlan, undoPlan, canUndo, usePlan, recommended, exerciseOf, exercise, typeOf, targetOf, allExercises, levelsNow, stepOf, setStep, profile, lastSession, weightNow } from './store.js';
import { newId, trim, weekSets, offers, PARTS } from './planner.js';
import { SKILLS } from './programs.js';
import { MAJOR } from './exercises.js';
import { showDay } from './time.js';
import { goalText, minutesOf } from './today.js';
import { pickExercise } from './library.js';
import { reasonLines } from './start.js';
import { exerciseSheet } from './progress.js';
import { draw, open } from './app.js';

let shown = 0;
const edit = change => { hideToast(); changePlan(p => { change(p); p.edited = true; }); draw(); };
const NAMES = 'ABCDEFGHIJ';
const newItem = (ex, more = {}) => {
  if (ex.startsWith('path:')) { const path = ex.slice(5); return { id: newId('i'), path, sets: path === 'handstand' ? 1 : 3, lo: path === 'handstand' ? 5 : 5, hi: path === 'handstand' ? 10 : 8, rest: path === 'handstand' ? 0 : 90, prio: 3, ...more }; }
  const e = exercise(ex);
  return { id: newId('i'), ex, sets: 3, lo: e.type === 'hold' ? 20 : 8, hi: e.type === 'hold' ? 40 : 12, rest: e.type === 'hold' ? 60 : 90, prio: 3, ...more };
};
const itemName = i => (i.path ? t(`path-${i.path}`) : nameOf(exercise(i.ex)));
const weekNames = () => [1, 2, 3, 4, 5, 6, 0].map(d => [d, showDay(`2026-02-0${d === 0 ? 1 : d + 1}`, language(), { weekday: 'short' })]); // 1 February 2026 was a Sunday

const undo = () => { if (undoPlan()) toast(t('undone')); draw(); };
const removed = () => toast(t('removed'), { label: t('undo'), run: undo });
export default {
  view() {
    const p = plan();
    if (!p) return '';
    shown = Math.min(shown, Math.max(0, p.days.length - 1));
    const day = p.days[shown], limit = profile()?.minutes ?? 60, minutes = day ? minutesOf(day) : 0;
    const sets = weekSets(p.days.map(d => ({ items: d.items.filter(exerciseOf) })), levelsNow(), allExercises()), low = MAJOR.filter(m => sets[m] < 4);
    return h`<header class="top">${glass('library', 'book', t('library'))}<div class="title-pill">${t('tab-plan')}</div>${glass('undo', 'undo', t('undo'))}</header>
      <section class="card" data-side="right"><h2>${t('trainingDays')}</h2><div class="week" role="group">${weekNames().map(([d, name]) => h`<button class="${p.weekdays.includes(d) ? 'on' : ''}" data-do="weekday" data-id="${d}" aria-pressed="${String(p.weekdays.includes(d))}">${name}</button>`)}</div>
        ${p.weekdays.length !== p.days.length && p.weekdays.length ? h`<p class="muted">${t('daysAndWorkouts', p.weekdays.length, p.days.length)}</p>` : ''}</section>
      <div class="pills">${p.days.map((d, n) => h`<button class="pill ${n === shown ? 'on' : ''}" data-do="show" data-id="${n}" aria-pressed="${String(n === shown)}">${t('dayName', d.name)}</button>`)}${p.days.length < 7 ? h`<button class="pill" data-do="add-day" aria-label="${t('addDay')}" title="${t('addDay')}">${icon('plus')}</button>` : ''}</div>
      ${day ? h`<section class="stack"><div class="between"><h1 class="break">${t('dayName', day.name)}</h1><span class="tag">${t('aboutMin', minutes)}</span></div>
        ${minutes > limit + 2 ? h`<section class="card stack"><p><b>${t('tooLong', minutes, limit)}</b></p><button class="soft" data-do="shorter">${t('shorter')}</button></section>` : ''}
        ${day.items.length ? h`<ol class="stack" id="order">${day.items.map((i, n) => { const e = exerciseOf(i); return e ? h`<li class="edit" data-n="${n}"><button class="grab" data-grab="${n}" aria-label="${t('move', itemName(i))}" title="${t('move', itemName(i))}">${icon('grip')}</button>${thumb(e)}<button class="open" data-do="item" data-id="${i.id}"><b class="break">${itemName(i)}</b><span class="muted num">${i.path ? h`${nameOf(e)}<br>` : ''}${goalText(i)}${weightNow(i) !== null ? ` · ${num(weightNow(i))} ${t('kg')}` : ''}</span></button><button class="out" data-do="remove" data-id="${i.id}" aria-label="${t('remove', itemName(i))}" title="${t('remove', itemName(i))}">${icon('close')}</button></li>` : ''; })}</ol>` : h`<p class="empty">${t('emptyDay')}</p>`}
        <button class="main" data-do="add">${icon('plus')}${t('addExercise')}</button>
        <div class="wrap"><button class="soft" data-do="copy">${icon('copy')}${t('copyDay')}</button><button class="soft" data-do="rename">${t('rename')}</button><button class="soft danger" data-do="remove-day">${icon('trash')}${t('deleteDay')}</button></div></section>` : h`<p class="empty">${t('noDays')}</p>`}
      ${low.length && p.days.length ? h`<section class="card" data-side="right"><h2>${t('littleWork')}</h2><p class="muted">${t('littleWorkText', low.map(m => t(`muscle-${m}`)))}</p></section>` : ''}
      ${p.reasons?.length ? h`<details class="card" data-side="right"><summary>${t('whyPlan')}</summary><ul class="why">${reasonLines(p.reasons).map(x => h`<li>${x}</li>`)}</ul></details>` : ''}
      <section class="card stack" data-side="right"><h2>${t('recommendedPlan')}</h2><p class="muted">${t('recommendedText')}</p><button class="soft" data-do="recommended">${t('backToRecommended')}</button></section>`;
  },
  after(root) {
    const u = root.querySelector('[data-do=undo]'); if (u) u.disabled = !canUndo();
    const list = root.querySelector('#order'); if (list) sortable(list, (from, to) => edit(p => { const x = p.days[shown].items; x.splice(to, 0, ...x.splice(from, 1)); }));
  },
  async act(name, el) {
    const id = el.dataset.id;
    if (name === 'library') open('library');
    if (name === 'undo') undo();
    if (name === 'weekday') { const d = Number(id); edit(p => { p.weekdays = p.weekdays.includes(d) ? p.weekdays.filter(x => x !== d) : [...p.weekdays, d].sort(); }); }
    if (name === 'show') { shown = Number(id); draw(); }
    if (name === 'add-day') newWorkout();
    if (name === 'copy') { const at = shown; shown++; edit(p => { const d = p.days[at]; p.days.splice(at + 1, 0, { id: newId('d'), name: freeName(p), items: d.items.map(i => ({ ...structuredClone(i), id: newId('i') })) }); }); toast(t('copied')); }
    if (name === 'remove-day' && await ask(t('deleteDay'), t('deleteDayText'), t('delete'))) edit(p => p.days.splice(shown, 1));
    if (name === 'rename') rename();
    if (name === 'remove') { edit(p => { const x = p.days[shown].items; x.splice(x.findIndex(i => i.id === id), 1); }); removed(); }
    if (name === 'item') itemSheet(id);
    if (name === 'add') pickExercise({ title: t('addExercise'), paths: true, taken: plan().days[shown].items.map(i => (i.path ? `path:${i.path}` : i.ex)), done: ex => { edit(p => p.days[shown].items.push(newItem(ex))); toast(t('added')); } });
    if (name === 'shorter') {
      const copy = structuredClone(plan().days[shown].items), items = copy.map(i => ({ ...i, ...(i.own ? {} : targetOf(i)), side: exerciseOf(i)?.side }));
      const cut = trim(items, profile()?.minutes ?? 60, typeOf);
      const text = cut.map(c => { const n = c.path ? t(`path-${c.path}`) : nameOf(exercise(c.ex)); return c.all ? t('cutAll', n) : c.minutes ? t('cutMinutes', c.minutes, n) : t('cutSets', c.sets, n); });
      if (cut.length && await ask(t('shorter'), t('shorterText', text), t('shorterYes'))) edit(p => { p.days[shown].items = items.map(({ side, ...i }) => ({ ...copy.find(c => c.id === i.id), sets: i.sets, hi: i.path === 'handstand' ? i.hi : copy.find(c => c.id === i.id).hi })); });
    }
    if (name === 'recommended' && await ask(t('backToRecommended'), t('recommendedAsk'), t('importYes'))) { usePlan(recommended()); shown = 0; toast(t('planChanged')); draw(); }
  },
};
// "+": a ready workout for one part of the body, or for one skill, or an empty one. Legs and upper body are never mixed
function newWorkout() {
  let part = null, all = [], shownWay = 0, extra = [];
  const add = (name, items, more = {}) => { shown = plan().days.length; edit(p => p.days.push({ id: newId('d'), name, items: items.map(({ side, ...i }) => ({ ...i, id: newId('i') })), ...more })); toast(t('added')); };
  const find = () => { all = offers(part, profile() ?? {}, { rules: rules(), all: allExercises(), levels: levelsNow(), paths: extra }); shownWay = Math.min(shownWay, Math.max(0, all.length - 1)); };
  const photo = id => h`<span class="thumb"><img class="art" src="img/petals/skill-${id}.jpg" alt="" width="900" height="1200" loading="lazy"></span>`;
  sheet({
    title: () => (part ? t('partName', part) : t('newWorkout')),
    view() {
      if (!part) return h`<h3>${t('whichPart')}</h3><div class="list">${Object.keys(PARTS).map(x => h`<button class="item" data-do="part" data-id="${x}">${thumb(exercise(FACE[x]))}<b class="grow">${t('partName', x)}</b>${icon('next')}</button>`)}</div>
        <h3>${t('oneSkill')}</h3><div class="list">${SKILLS.map(x => h`<button class="item" data-do="skill" data-id="${x}" ${skillWorkout(x) ? '' : 'disabled'}>${photo(x)}<b class="grow">${t('skillName', x)}</b>${icon('plus')}</button>`)}</div>
        <button class="soft" data-do="empty">${t('emptyWorkout')}</button>`;
      const o = all[shownWay];
      return h`${o ? h`<p class="muted">${t('chooseWay')}</p><div class="pills">${all.map((x, n) => h`<button class="pill ${n === shownWay ? 'on' : ''}" data-do="way" data-id="${n}" aria-pressed="${String(n === shownWay)}">${t('dayName', `part:${part}:${x.key}`)}</button>`)}</div>
        <section class="card"><div class="between"><h2>${t('dayName', `part:${part}:${o.key}`)}</h2><span class="tag">${t('aboutMin', o.minutes)}</span></div><div class="list">${o.items.map(i => h`<div class="item">${thumb(exerciseOf(i))}<span class="grow"><b class="break">${itemName(i)}</b><span class="muted num">${goalText(i)}</span></span></div>`)}</div></section>
        ${part === 'legs' ? '' : h`<h3>${t('withSkill')}</h3><div class="pills">${['handstand', 'lsit'].map(x => h`<button class="pill ${extra.includes(x) ? 'on' : ''}" data-do="extra" data-id="${x}" aria-pressed="${String(extra.includes(x))}">${t('skillName', x)}</button>`)}</div>`}
        <button class="main" data-do="take">${t('takeThis')}</button>` : h`<p class="empty">${t('noOffers')}</p><button class="soft" data-do="empty">${t('emptyWorkout')}</button>`}<button class="link" data-do="other">${t('back')}</button>`;
    },
    act(name, el, me) {
      const id = el.dataset.id;
      if (name === 'empty') { me.close(); return add(freeName(plan()), []); }
      if (name === 'skill') { me.close(); return add(`skill:${id}`, skillWorkout(id), { skill: id }); }
      if (name === 'take') { me.close(); return add(`part:${part}:${all[shownWay].key}`, all[shownWay].items); }
      if (name === 'part') { part = id; shownWay = 0; extra = []; find(); }
      if (name === 'way') shownWay = Number(id);
      if (name === 'extra') { extra = extra.includes(id) ? extra.filter(x => x !== id) : [...extra, id]; find(); }
      if (name === 'other') part = null;
      me.draw(); me.box.querySelector('.sheet-body').scrollTop = 0;
    },
  });
}
const FACE = { legs: 'hip-thrust', back: 'lat-pulldown', chest: 'db-bench', upper: 'db-shoulder-press', core: 'dead-bug' }; // the picture of each part
const freeName = p => [...NAMES].find(x => !p.days.some(d => d.name === x)) ?? '+';
function rename() {
  let name = t('dayName', plan().days[shown].name);
  if (plan().days[shown].name.length === 1) name = plan().days[shown].name;
  sheet({ form: true, title: t('rename'), view: () => h`<label class="field">${t('name')}<input data-field="name" data-live maxlength="24" value="${name}"></label><button class="main" data-do="save">${t('save')}</button>`, input: (_, v) => { name = v; }, act(_, __, me) { me.close(); if (name.trim()) edit(p => { p.days[shown].name = name.trim(); }); } });
}

function itemSheet(id) {
  let kept = false; // all changes in this window are one step for "Undo"
  const day = plan().days[shown].id, find = p => p.days.find(d => d.id === day)?.items.find(i => i.id === id);
  sheet({
    title: () => { const i = find(plan()); return i ? itemName(i) : ''; },
    view() {
      const i = find(plan()); if (!i) return '';
      const e = exerciseOf(i), type = typeOf(i), goal = targetOf(i), last = lastSession(e.id);
      const what = t(type === 'practice' ? 'minutesLabel' : type === 'hold' ? 'secondsLabel' : 'repsLabel');
      return h`${i.path ? h`<p class="muted">${t('pathItem', nameOf(e))}</p>` : ''}
        ${type === 'practice' ? '' : stepper({ id: 'sets', value: i.sets, min: 1, max: 12, label: t('sets') })}
        ${stepper({ id: 'lo', value: goal.lo, min: 1, max: 600, step: type === 'hold' ? 5 : 1, label: `${what}: ${t('from')}` })}${stepper({ id: 'hi', value: goal.hi, min: 1, max: 600, step: type === 'hold' ? 5 : 1, label: `${what}: ${t('to')}` })}
        ${type === 'weight' ? h`${stepper({ id: 'weight', value: weightNow(i), step: stepOf(e.id), label: t('weight'), unit: t('kg') })}<p class="muted">${t('planWeight')}</p>${stepper({ id: 'step', value: stepOf(e.id), step: .5, min: .5, max: 20, label: t('smallStep'), unit: t('kg') })}` : ''}
        ${type === 'practice' ? '' : stepper({ id: 'rest', value: i.rest, step: 15, min: 0, max: 600, label: t('restTime'), unit: t('sec') })}
        <div class="wrap">${last ? h`<button class="soft" data-do="progress">${icon('progress')}${t('showProgress')}</button>` : ''}<button class="soft" data-do="replace">${icon('swap')}${t('replace')}</button><button class="soft danger" data-do="remove">${icon('trash')}${t('delete')}</button></div><button class="main" data-do="close">${t('done')}</button>`;
    },
    input(k, v, me) {
      let n = readNumber(v);
      hideToast();
      if (k === 'step') { if (!n) return me.draw(); setStep(exerciseOf(find(plan())).id, n); const w = me.box.querySelector('[data-field=weight]'); if (w) w.closest('.stepper').dataset.step = n; return; }
      if (n === null && k !== 'weight') return me.draw();
      if (k !== 'weight') n = Math.round(n);
      if (changePlan(p => {
        const i = find(p), goal = targetOf(i); p.edited = true;
        if (k === 'lo' || k === 'hi') { Object.assign(i, { lo: goal.lo, hi: goal.hi, [k]: Math.max(1, n), ...(i.path && { own: true }) }); if (i.lo > i.hi) { if (k === 'lo') i.hi = i.lo; else i.lo = i.hi; } }
        else if (k === 'weight') { i.weight = n; i.weightAt = Date.now(); } else i[k] = Math.max(k === 'sets' ? 1 : 0, n);
      }, !kept)) kept = true;
      if (k === 'lo' || k === 'hi') { const g = targetOf(find(plan())); for (const x of ['lo', 'hi']) me.box.querySelector(`[data-field=${x}]`).value = num(g[x]); }
    },
    act(name, _, me) {
      const i = find(plan());
      if (name === 'progress') { me.close(); exerciseSheet(exerciseOf(i).id); }
      if (name === 'remove') { me.close(); edit(p => { const d = p.days.find(x => x.id === day); d.items = d.items.filter(x => x.id !== id); }); removed(); }
      if (name === 'replace') { me.close(); pickExercise({ title: t('replace'), like: exerciseOf(i), paths: true, taken: [], done: ex => { edit(p => { const d = p.days.find(x => x.id === day), n = d.items.findIndex(x => x.id === id), e = exercise(ex), old = exerciseOf(i), same = e && old.type === e.type; d.items[n] = newItem(ex, { id, sets: i.path === 'handstand' ? 3 : ex === 'path:handstand' ? 1 : i.sets, ...(same && !i.path && { lo: i.lo, hi: i.hi }), rest: i.rest || 75 }); }); toast(t('replaced')); } }); }
    },
    closed: draw,
  });
}

// ---------- drag and drop (finger, mouse, or arrow keys) ----------
export function sortable(list, moved) {
  for (const grip of list.querySelectorAll('[data-grab]')) {
    grip.addEventListener('keydown', e => {
      const from = Number(grip.dataset.grab), to = from + (e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0);
      if (to === from || to < 0 || to >= list.children.length) return;
      e.preventDefault(); moved(from, to); document.querySelector(`[data-grab="${to}"]`)?.focus();
    });
    grip.addEventListener('pointerdown', e => {
      if (e.button) return;
      e.preventDefault(); grip.focus({ preventScroll: true });
      const row = grip.closest('.edit'), rows = [...list.children], from = rows.indexOf(row), places = rows.map(r => ({ top: r.offsetTop, height: r.offsetHeight }));
      const startY = e.clientY, startScroll = scrollY; let to = from, lastY = e.clientY, on = true;
      const gap = 10;
      row.classList.add('moving'); list.classList.add('dragging');
      try { grip.setPointerCapture(e.pointerId); } catch { /* a test tap */ }
      const place = () => {
        const dy = lastY - startY + scrollY - startScroll, middle = places[from].top + places[from].height / 2 + dy;
        row.style.transform = `translateY(${dy}px)`;
        to = from;
        places.forEach((p, n) => { const c = p.top + p.height / 2; if (n < from && middle < c) to = Math.min(to, n); if (n > from && middle > c) to = Math.max(to, n); });
        rows.forEach((r, n) => { if (n !== from) r.style.transform = n > from && n <= to ? `translateY(${-(places[from].height + gap)}px)` : n < from && n >= to ? `translateY(${places[from].height + gap}px)` : ''; });
      };
      const glide = () => { if (!on) return; const edge = 90, way = lastY < edge ? lastY - edge : lastY > innerHeight - edge - 60 ? lastY - innerHeight + edge + 60 : 0; if (way) { scrollBy(0, way / 7); place(); } requestAnimationFrame(glide); };
      const move = ev => { lastY = ev.clientY; place(); };
      const end = ev => {
        on = false;
        grip.removeEventListener('pointermove', move); grip.removeEventListener('pointerup', end); grip.removeEventListener('pointercancel', end);
        rows.forEach(r => { r.style.transform = ''; }); row.classList.remove('moving'); list.classList.remove('dragging');
        if (ev.type === 'pointerup' && to !== from) moved(from, to);
      };
      grip.addEventListener('pointermove', move); grip.addEventListener('pointerup', end); grip.addEventListener('pointercancel', end);
      glide();
    });
  }
}
