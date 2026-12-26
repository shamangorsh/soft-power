// The exercise library: search, details, your own exercises, and the "choose an exercise" window
import { h, icon, glass, sheet, ask, toast, thumb, picture, nameOf, pills } from './ui.js';
import { t, exTips } from './text.js';
import { allExercises, exercise, put, limits, plan, changePlan } from './store.js';
import { PATHS, LEVELS, MUSCLES, EQUIPMENT, usable, alternatives } from './exercises.js';
import { newId } from './planner.js';
import { draw, open } from './app.js';
import { showPath } from './skills.js';

let search = '', muscle = '';
const mine = () => Object.values(allExercises()).filter(e => !e.hidden);
// Search: "pushup", "push up" and "squats" all find what you mean; "е" and "ё" are the same letter
const plain = s => s.toLowerCase().replace(/ё/g, 'е').replace(/\u2060/g, ''), solid = s => plain(s).replace(/[\s\-‑–]/g, ''), root = w => (w.length > 4 ? w.slice(0, -1) : w.replace(/s$/, ''));
export const found = (text, q) => !q.trim() || solid(text).includes(solid(q)) || plain(q).split(/[\s\-‑–]+/).filter(Boolean).every(w => plain(text).includes(root(w)) || solid(text).includes(root(w)));
const fits = (e, q, m) => (!m || e.main.includes(m)) && found(`${nameOf(e)} ${e.main.map(x => t(`muscle-${x}`)).join(' ')}`, q);
const about = e => `${e.main.map(m => t(`muscle-${m}`)).join(', ')} · ${t(`level-${e.level}`)}`;
const row = (e, act) => h`<button class="item" data-do="${act}" data-id="${e.id}">${thumb(e)}<span class="grow"><b class="break">${nameOf(e)}</b><span class="muted">${about(e)}</span></span>${icon('next')}</button>`;
const filters = (q, m) => h`<label class="field">${t('search')}<input type="search" data-field="search" data-live value="${q}" autocomplete="off"></label><label class="field">${t('muscle')}<select data-field="muscle"><option value="">${t('allMuscles')}</option>${MUSCLES.map(x => h`<option value="${x}" ${x === m ? 'selected' : ''}>${t(`muscle-${x}`)}</option>`)}</select></label>`;
const rows = (all, act) => (all.length ? h`<div class="list">${all.map(e => row(e, act))}</div>` : h`<p class="empty">${t('nothingFound')}</p>`);
const byName = (a, b) => (b.own ? 1 : 0) - (a.own ? 1 : 0) || nameOf(a).localeCompare(nameOf(b));

export default {
  view: () => h`<header class="top">${glass('back', 'back', t('back'))}<div class="title-pill">${t('library')}</div>${glass('new', 'plus', t('newExercise'))}</header>
    <section class="card stack">${filters(search, muscle)}</section><section class="card" id="found">${rows(mine().filter(e => fits(e, search, muscle)).sort(byName), 'show')}</section>`,
  field(name, value) {
    if (name === 'search') search = value; else muscle = value;
    document.querySelector('#found').innerHTML = rows(mine().filter(e => fits(e, search, muscle)).sort(byName), 'show');
  },
  act(name, el) {
    if (name === 'back') history.length > 1 ? history.back() : open('today');
    if (name === 'new') editOwn();
    if (name === 'show') showExercise(el.dataset.id);
  },
};

export function showExercise(id) {
  const e = exercise(id), others = alternatives(e, limits(), allExercises()).filter(x => !x.hidden).slice(0, 4);
  const [path] = Object.entries(PATHS).find(([, p]) => p.levels.includes(id)) ?? [];
  sheet({
    title: nameOf(e),
    view: () => h`<section class="card">${picture(e)}<ul class="tips">${exTips(e.id, e.own ? e : null).map(x => h`<li>${x}</li>`)}</ul></section>
      <table><tbody><tr><td>${t('mainMuscles')}</td><td>${e.main.map(m => t(`muscle-${m}`)).join(', ')}</td></tr>${e.help.length ? h`<tr><td>${t('helpMuscles')}</td><td>${e.help.map(m => t(`muscle-${m}`)).join(', ')}</td></tr>` : ''}<tr><td>${t('equipment')}</td><td>${e.eq.map(x => t(`eq-${x}`)).join(` ${t('or')} `)}</td></tr><tr><td>${t('difficulty')}</td><td>${t(`level-${e.level}`)}</td></tr>${e.care.length ? h`<tr><td>${t('careful')}</td><td>${e.care.map(x => t(`area-${x}`)).join(', ')}</td></tr>` : ''}</tbody></table>
      ${others.length ? h`<h3>${t('alternatives')}</h3><div class="list">${others.map(x => row(x, 'show'))}</div>` : ''}
      ${path ? h`<button class="soft" data-do="path">${t('openPath', t(`path-${path}`))}</button>` : ''}${e.own ? h`<div class="wrap"><button class="soft" data-do="edit">${t('change')}</button><button class="soft danger" data-do="delete">${icon('trash')}${t('delete')}</button></div>` : ''}`,
    async act(name, el, me) {
      if (name === 'show') { me.close(); showExercise(el.dataset.id); }
      if (name === 'path') { me.close(); showPath(path); open('skills'); }
      if (name === 'edit') { me.close(); editOwn(e); }
      if (name === 'delete' && await ask(t('delete'), t('deleteOwnText'), t('delete'))) {
        me.close(); put(e.id, 'exercise', { ...e, hidden: true }); // the name stays for the old workouts
        if (plan()) changePlan(p => { for (const d of p.days) d.items = d.items.filter(i => i.ex !== e.id); });
        toast(t('deleted')); draw();
      }
    },
  });
}

export function editOwn(old = null, done = null) {
  const e = structuredClone(old ?? { id: newId('own'), own: true, family: 'own', name: '', main: [], help: [], eq: ['body'], care: [], level: 1, type: 'weight', side: false, step: 2.5, tips: [] });
  let problem = '';
  sheet({
    form: true, title: t(old ? 'change' : 'newExercise'),
    view: () => h`<label class="field">${t('name')}<input data-field="name" data-live maxlength="60" value="${e.name}"></label>
      <h3>${t('mainMuscles')}</h3><div class="pills">${MUSCLES.map(m => h`<button class="pill ${e.main.includes(m) ? 'on' : ''}" data-do="main" data-id="${m}" aria-pressed="${String(e.main.includes(m))}">${t(`muscle-${m}`)}</button>`)}</div>
      ${old ? '' : h`<h3>${t('howCount')}</h3>${pills('type', [['weight', t('typeWeight')], ['reps', t('typeReps')], ['hold', t('typeHold')]], e.type)}`}
      <h3>${t('equipment')}</h3><div class="pills">${EQUIPMENT.map(m => h`<button class="pill ${e.eq.includes(m) ? 'on' : ''}" data-do="eq" data-id="${m}" aria-pressed="${String(e.eq.includes(m))}">${t(`eq-${m}`)}</button>`)}</div>
      <h3>${t('difficulty')}</h3>${pills('level', [1, 2, 3].map(x => [String(x), t(`level-${x}`)]), String(e.level))}
      <label class="switch"><span>${t('eachSide')}</span><input type="checkbox" data-field="side" ${e.side ? 'checked' : ''}></label>
      <label class="field">${t('tipsLabel')}<textarea data-field="tips" data-live maxlength="500">${e.tips.join('\n')}</textarea></label>
      ${problem ? h`<p role="alert"><b>${problem}</b></p>` : ''}<button class="main" data-do="save">${t('save')}</button>`,
    input(k, v) { if (k === 'tips') e.tips = v.split('\n').map(x => x.trim()).filter(Boolean).slice(0, 4); else e[k] = v; },
    act(name, el, me) {
      const id = el.dataset.id;
      if (name === 'main' || name === 'eq') e[name] = e[name].includes(id) ? e[name].filter(x => x !== id) : [...e[name], id];
      if (name === 'type') e.type = id;
      if (name === 'level') e.level = Number(id);
      if (name === 'save') {
        e.name = e.name.trim();
        if (!e.name || !e.main.length) { problem = t('needNameMuscle'); return me.draw(); }
        if (!e.eq.length) e.eq = ['body'];
        put(e.id, 'exercise', e); me.close(); toast(t('saved')); return done ? done(e.id) : draw();
      }
      me.draw();
    },
  });
}

// Choose an exercise. like = show similar ones first
export function pickExercise({ title, like = null, paths = false, taken = [], done }) {
  let q = '', m = '';
  const who = limits();
  const results = () => {
    const all = mine().filter(e => !LEVELS.has(e.id) && e.id !== like?.id && !taken.includes(e.id) && fits(e, q, m));
    const same = like && !q && !m ? alternatives(like, who, Object.fromEntries(all.map(e => [e.id, e]))).slice(0, 8) : [];
    const good = all.filter(e => !same.includes(e) && usable(e, who)).sort(byName), rest = all.filter(e => !same.includes(e) && !usable(e, who)).sort(byName);
    const skill = paths && !m ? Object.keys(PATHS).filter(p => !taken.includes(`path:${p}`) && found(t(`path-${p}`), q)) : [];
    return h`${same.length ? h`<h3>${t('sameMuscles')}</h3>${rows(same, 'take')}` : ''}${skill.length ? h`<h3>${t('tab-skills')}</h3><div class="list">${skill.map(p => h`<button class="item" data-do="take" data-id="path:${p}">${thumb(exercise(PATHS[p].levels.at(-1)))}<span class="grow"><b>${t(`path-${p}`)}</b><span class="muted">${t('followsLevel')}</span></span>${icon('next')}</button>`)}</div>` : ''}
      ${same.length || skill.length ? h`<h3>${t('allExercises')}</h3>` : ''}${good.length || !(same.length || skill.length || rest.length) ? rows(good, 'take') : ''}${rest.length ? h`<h3>${t('notForYou')}</h3>${rows(rest, 'take')}` : ''}`;
  };
  sheet({
    title, view: () => h`${filters(q, m)}<button class="soft" data-do="new">${icon('plus')}${t('newExercise')}</button><div id="choose" class="stack">${results()}</div>`,
    input(k, v, me) { if (k === 'search') q = v; else m = v; me.box.querySelector('#choose').innerHTML = results(); },
    act(name, el, me) { if (name === 'take') { me.close(); done(el.dataset.id); } if (name === 'new') { me.close(); editOwn(null, done); } },
  });
}
