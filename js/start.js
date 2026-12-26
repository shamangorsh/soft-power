// First questions: one question on each screen, then the individual plan
import { h, glass, stepper, readNumber, pills, laptop } from './ui.js';
import { t, exName } from './text.js';
import { profile, plan, settings, setSettings, put, recommended, usePlan, setLevel, levelsNow, allExercises, list, finishedWorkouts } from './store.js';
import { EQUIPMENT, AREAS, PATHS, LIBRARY, usable } from './exercises.js';
import { startLevel } from './rules.js';
import { dayMinutes } from './planner.js';
import { today } from './time.js';
import { readMeta, writeMeta } from './db.js';
import { ready, account } from './sync.js';
import { accountSheet, openBackup } from './settings.js';
import { draw, open } from './app.js';

const EMPTY = { goals: [], experience: null, pause: null, days: 3, minutes: 60, equipment: [], pain: [], love: [], avoid: [], age: null, height: null, weight: null, sex: null, start: { pushups: null, pullups: null, hang: null, wall: null, tuck: null } };
const STEPS = ['welcome', 'goals', 'experience', 'pause', 'days', 'minutes', 'equipment', 'pain', 'love', 'avoid', 'about', 'pushups', 'pullups', 'hang', 'wall', 'tuck', 'plan'];
let me = null, step = 0, made = null;
export const loadDraft = async () => { const d = await readMeta('draft'); if (d) { me = d.me; step = Math.min(d.step, STEPS.length - 2); } };
const keep = () => writeMeta('draft', { me, step });

const toggle = (list, x) => (list.includes(x) ? list.filter(y => y !== x) : [...list, x]);
const option = (act, id, label, on, note = '', mark = null) => h`<button class="option ${on ? 'on' : ''}" data-do="${act}" data-id="${id}" aria-pressed="${String(on)}"><span>${label}${note && h`<small>${note}</small>`}</span>${mark && h`<em>${mark}</em>`}</button>`;
const one = (key, ids) => h`<div class="stack">${ids.map(id => option('one', id, t(`${key}-${id}`), me[key] === (typeof EMPTY[key] === 'number' ? Number(id) : id)))}</div>`;

function levels() {
  const now = levelsNow(), a = me.start, known = { pull: [a.pullups, a.hang], push: [a.pushups], handstand: [a.wall], lsit: [a.tuck] };
  return Object.fromEntries(Object.keys(PATHS).map(p => [p, profile() && known[p].every(x => x === null) ? now[p] : startLevel(p, a)]));
}
export const reasonText = ([key, v]) => {
  const place = x => (x.path ? t(`path-${x.path}`) : exName(x.ex));
  if (key === 'goal') return t('why-goal', v.goals.map(g => t(`goal-${g}`)));
  if (key === 'cut') return t('why-cut', t('dayName', v.day), v.minutes, v.cut.map(c => (c.all ? t('cutAll', place(c)) : c.minutes ? t('cutMinutes', c.minutes, place(c)) : t('cutSets', c.sets, place(c)))));
  if (key === 'swaps') return t('why-swaps', v.map(x => [exName(x.from), exName(x.to)]));
  if (key === 'love') return t('why-love', exName(v.ex));
  if (key === 'pain') return t('why-pain', v.pain.map(a => t(`area-${a}`)));
  if (key === 'noExercise') return t('why-noExercise', t(`muscle-${v.muscle}`));
  if (key === 'levels') return t('why-levels', v.paths.map(p => `${t(`path-${p}`)}: ${exName(PATHS[p].levels[v.levels[p]])}`), v.unknown);
  if (key === 'moreSets') return t('why-moreSets', v.sets);
  if (key === 'days') return t('why-days', v.days, v.minutes);
  return t(`why-${key}`);
};

// Changed exercises stand together in one line
export const reasonLines = all => { const swaps = all.filter(r => r[0] === 'swap').map(r => r[1]), at = all.findIndex(r => r[0] === 'swap'); return all.flatMap((r, n) => (r[0] !== 'swap' ? [r] : n === at ? [['swaps', swaps]] : [])).map(reasonText); };

const SCREEN = {
  welcome: () => h`<section class="hello"><img ${laptop.matches ? h`src="img/wide/hug-set-far.webp" width="3300" height="1200"` : h`src="img/petals/poster-hug-set-tall.jpg" width="1080" height="2400"`} alt=""><h1>${t('welcome')}</h1><p>${t('welcomeText')}</p></section>
    <div class="stack"><p class="muted">${t('installFirst')}</p><button class="link" data-do="import">${t('haveBackup')}</button><input type="file" accept="application/json,.json" data-field="file" hidden></div>`,
  goals: () => h`<div class="stack">${['strength', 'muscle', 'calisthenics', 'health'].map(g => option('goals', g, t(`goal-${g}`), me.goals.includes(g), '', me.goals.includes(g) ? me.goals.indexOf(g) + 1 : null))}</div>`,
  experience: () => one('experience', ['new', 'some', 'years']),
  pause: () => one('pause', ['none', 'weeks', 'months', 'year']),
  days: () => one('days', [2, 3, 4, 5]),
  minutes: () => one('minutes', [30, 45, 60, 75, 90]),
  equipment: () => h`<div class="stack">${EQUIPMENT.map(x => option('equipment', x, t(`eq-${x}`), me.equipment.includes(x)))}</div>`,
  pain: () => h`<div class="stack">${option('no-pain', '', t('noPain'), !me.pain.length)}</div><div class="pills">${AREAS.map(a => h`<button class="pill ${me.pain.includes(a) ? 'on' : ''}" data-do="pain" data-id="${a}" aria-pressed="${String(me.pain.includes(a))}">${t(`area-${a}`)}</button>`)}</div><p class="muted">${t('painNote')}</p>`,
  love: () => chooser('love'), avoid: () => chooser('avoid'),
  about: () => h`<div class="stack">${stepper({ id: 'age', value: me.age, min: 10, max: 100, label: t('age') })}${stepper({ id: 'height', value: me.height, min: 100, max: 230, label: t('height'), unit: t('cm') })}${stepper({ id: 'weight', value: me.weight, step: .5, min: 25, max: 300, label: t('weight'), unit: t('kg') })}
    <p class="muted">${t('sexOptional')}</p>${pills('sex', [['female', t('female')], ['male', t('male')], ['', t('notSay')]], me.sex ?? '')}</div>`,
  ...Object.fromEntries(['pushups', 'pullups', 'hang', 'wall', 'tuck'].map(k => [k, () => h`<div class="stack">
    ${stepper({ id: `start.${k}`, value: me.start[k], step: ['hang', 'wall', 'tuck'].includes(k) ? 5 : 1, max: 600, label: t(['hang', 'wall', 'tuck'].includes(k) ? 'secondsLabel' : 'repsLabel'), big: true })}
    ${option('unknown', k, t('dontKnow'), me.start[k] === null)}<p class="muted">${t(`how-${k}`)}</p></div>`])),
  plan: () => {
    made ??= recommended(me, levels());
    const type = i => LIBRARY[i.path ? PATHS[i.path].levels[made.levels[i.path]] : i.ex]?.type ?? allExercises()[i.ex]?.type;
    return h`<section class="card"><h2>${t('whyPlan')}</h2><ul class="why">${reasonLines(made.reasons).map(x => h`<li>${x}</li>`)}</ul></section>
      ${made.days.map(d => h`<section class="card"><div class="between"><h2>${t('dayName', d.name)}</h2><span class="tag">${t('aboutMin', dayMinutes(d.items, type))}</span></div>
        <ul class="tips">${d.items.map(i => h`<li>${i.path ? t(`path-${i.path}`) : exName(i.ex, allExercises()[i.ex])}</li>`)}</ul></section>`)}
      ${plan() && h`<p class="muted">${t('replacesPlan')}</p>`}`;
  },
};
function chooser(key) {
  const other = key === 'love' ? 'avoid' : 'love', who = { equipment: me.equipment, pain: [], avoid: [] };
  const all = Object.values(allExercises()).filter(e => !e.family.startsWith('path-') && !me[other].includes(e.id) && usable(e, who)).map(e => [e.id, exName(e.id, e.own ? e : null)]);
  if (key === 'avoid') all.unshift(...Object.keys(PATHS).map(p => [`path:${p}`, t(`path-${p}`)]));
  return h`<div class="pills">${all.map(([id, name]) => h`<button class="pill ${me[key].includes(id) ? 'on' : ''}" data-do="${key}" data-id="${id}" aria-pressed="${String(me[key].includes(id))}">${name}</button>`)}</div>`;
}
const answered = () => ({ goals: me.goals.length, experience: me.experience, pause: me.pause, equipment: me.equipment.length })[STEPS[step]] ?? true;

export function restart() { me = structuredClone({ ...EMPTY, ...profile() }); step = 1; made = null; keep(); open('start'); }

export default {
  frame: 'ask with-dock',
  view() {
    me ??= structuredClone({ ...EMPTY, ...profile() });
    const name = STEPS[step];
    const langs = () => h`<div class="langs" role="group">${[['en', 'EN', 'English'], ['ru', 'RU', 'Русский']].map(([id, short, full]) => h`<button class="pill ${id === document.documentElement.lang ? 'on' : ''}" data-do="lang" data-id="${id}" aria-label="${short}, ${full}" aria-pressed="${String(id === document.documentElement.lang)}">${short}</button>`)}</div>`;
    return h`<header class="top">${step || profile() ? glass(step ? 'back' : 'quit', step ? 'back' : 'close', t('back')) : h`<span></span>`}<div class="steps" aria-hidden="true">${(step ? STEPS.slice(1) : []).map((_, n) => h`<i class="${n < step - 1 ? 'done' : n === step - 1 ? 'now' : ''}"></i>`)}</div>${!step ? langs() : profile() ? glass('quit', 'close', t('close')) : h`<span></span>`}</header>
      ${name !== 'welcome' ? h`<div><h1>${t(`q-${name}`)}</h1>${t(`q-${name}-note`) && h`<p class="muted">${t(`q-${name}-note`)}</p>`}</div>` : ''}
      <div class="stack">${SCREEN[name]()}</div>`;
  },
  dock: () => {
    const next = h`<button class="main" data-do="next" ${answered() ? '' : 'disabled'}>${t(STEPS[step] === 'plan' ? 'usePlan' : STEPS[step] === 'welcome' ? 'letsGo' : 'next')}</button>`;
    if (STEPS[step] !== 'welcome' || !ready) return next;
    return account() ? h`<p class="dock-note" role="status">${t('signedIn', account().email)}</p>${next}` : h`<div class="dock-two"><button class="soft" data-do="login">${t('logIn')}</button>${next}</div>`;
  },
  field(name, value, event) {
    if (name === 'file') { const f = event.target.files[0]; event.target.value = ''; if (f) openBackup(f); return; }
    const n = readNumber(value);
    if (name.startsWith('start.')) me.start[name.slice(6)] = n === null ? null : Math.round(n); else me[name] = n;
    keep(); // the page is not drawn again here: the button under your finger must stay the same button
    const u = document.querySelector('[data-do=unknown]'); if (u) { const on = me.start[u.dataset.id] === null; u.classList.toggle('on', on); u.setAttribute('aria-pressed', String(on)); }
    const next = document.querySelector('#dock .main'); if (next) next.disabled = !answered();
  },
  act(name, el) {
    const id = el.dataset.id, key = STEPS[step];
    if (name === 'lang') { setSettings({ lang: id }); return draw(); }
    if (name === 'quit') { me = null; step = 0; writeMeta('draft', undefined); return open('today'); }
    if (name === 'login') return accountSheet(false);
    if (name === 'import') return document.querySelector('[data-field=file]').click();
    if (name === 'back') { step--; made = null; }
    if (name === 'one') me[key] = typeof EMPTY[key] === 'number' ? Number(id) : id;
    if (['goals', 'equipment', 'pain', 'love', 'avoid'].includes(name)) me[name] = toggle(me[name], id);
    if (name === 'no-pain') me.pain = [];
    if (name === 'sex') me.sex = id || null;
    if (name === 'unknown') me.start[id] = null;
    if (name === 'next') {
      if (key === 'plan') return finish();
      step++; made = null; scrollTo(0, 0);
    }
    keep(); draw();
    if (laptop.matches && (name === 'next' || name === 'back')) document.querySelector('.option, .ask .pills .pill, .stepper input')?.focus({ preventScroll: true }); // with a keyboard the next answer is ready
  },
};

function finish() {
  const first = !profile(), lv = levels();
  if (first) setSettings({ lang: settings().lang ?? document.documentElement.lang });
  put('profile', 'profile', { ...me, since: first || !finishedWorkouts().length ? today() : profile().since });
  for (const [path, level] of Object.entries(lv)) if (first || levelsNow()[path] !== level) setLevel(path, level);
  if (me.weight && !list('weight').some(w => w.date === today())) put(`bw-${today()}`, 'weight', { date: today(), value: me.weight });
  usePlan(made);
  me = null; step = 0; made = null; writeMeta('draft', undefined);
  open('today');
}
