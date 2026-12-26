// Body: numbers that you enter yourself. The app never guesses fat or muscle, and never says "good" or "bad".
import { h, icon, glass, stepper, readNumber, sheet, ask, toast, pills, $ } from './ui.js';
import { t, num, language } from './text.js';
import { people, list, put, remove, get } from './store.js';
import { photos, putPhoto, removePhoto } from './db.js';
import { bodyParts, fatPercent, musclePercent, weekAverage, round } from './rules.js';
import { newId } from './planner.js';
import { today, showDay, addDays, daysBetween } from './time.js';
import { lineChart } from './chart.js';
import { draw, open } from './app.js';

const PARTS = ['armR', 'armL', 'trunk', 'legR', 'legL'];
const TAPE = ['chest', 'waist', 'hips', 'arm', 'thigh', 'calf'];
const PIN = { armOne: [20, 41], armTwo: [80, 41], trunk: [50, 33], legOne: [34, 71], legTwo: [66, 71] };
let part = 'muscle', range = '3m', a = null, b = null, pictures = [], urls = [];
const DAYS = { '1m': 30, '3m': 91, '1y': 365, all: 99999 };
const byDate = (x, y) => (x.date === y.date ? (x.id < y.id ? -1 : 1) : x.date < y.date ? -1 : 1);
const long = d => showDay(d, language(), { day: 'numeric', month: 'long', year: 'numeric' });
const change = (now, old, digits = 1) => { if (now === null || now === undefined || old === null || old === undefined) return null; const d = round(now - old, digits); return `${d > 0 ? '+' : d < 0 ? '−' : '±'}${num(Math.abs(d), digits)}`; };
export const weights = () => { // your quick entries, and the weight of a body check when there is no entry for this day
  const all = new Map(list('check').filter(c => c.weight).map(c => [c.date, c.weight]));
  for (const w of list('weight')) all.set(w.date, w.value);
  return [...all].map(([date, value]) => ({ date, value })).sort(byDate);
};
export async function loadPhotos() { // called after the page is on the screen
  pictures = await photos();
  urls.forEach(u => URL.revokeObjectURL(u));
  urls = pictures.map(p => URL.createObjectURL(p.blob));
  const box = $('#photos');
  if (box) box.innerHTML = pictures.length ? h`<div class="photos">${pictures.map((p, i) => h`<button data-do="photo" data-id="${p.id}"><img src="${urls[i]}" alt="${long(p.date)}"><span class="tiny">${showDay(p.date, language())}</span></button>`)}</div>` : '';
}

export default {
  view() {
    const w = weights(), last = w.at(-1), average = weekAverage(w), checks = list('check').sort(byDate), now = checks.at(-1), before = checks.at(-2), start = addDays(today(), -DAYS[range]);
    const shown = w.filter(x => x.date >= start), tape = list('tape').sort(byDate);
    return h`<header class="top"><span></span><div class="title-pill">${t('tab-body')}</div>${glass('settings', 'cog', t('settings'))}</header>
      <section class="card stack"><h2>${t('weight')}</h2>${stepper({ id: 'weight', value: get(`bw-${today()}`)?.value ?? last?.value ?? null, step: .1, min: 20, max: 300, typed: true, label: last && last.date !== today() ? t('lastWeight', num(last.value), showDay(last.date, language())) : t('todayIs', showDay(today(), language())), unit: t('kg'), big: true })}
        <button class="main" data-do="save-weight">${t('save')}</button>
        ${average.length ? h`${daysBetween(last.date, today()) < 7 ? h`<div class="between"><span>${t('average7')}</span><b class="big">${num(average.at(-1).value, 1)}<small>${t('kg')}</small></b></div>` : ''}
        ${pills('range', [['1m', t('range1')], ['3m', t('range3')], ['1y', t('range12')], ['all', t('rangeAll')]], range, 'four')}
        ${lineChart({ unit: t('kg'), label: t('weight'), series: [{ name: t('dayPoint'), color: '--c2', points: shown, line: false }, { name: t('average7'), color: '--c1', points: average.filter(x => x.date >= start), dots: false, wide: 3 }] })}
        ${list('weight').length ? h`<button class="link" data-do="weights">${t('allEntries')}</button>` : ''}` : ''}<p class="muted">${t('weightNote')}</p></section>
      ${now ? checkCard(now, before) : h`<section class="card stack" data-side="right"><div class="figures">${figure('front', {}, '')}${figure('back', {}, '')}</div><h2>${t('bodyCheck')}</h2><p>${t('bodyCheckText')}</p><button class="main" data-do="new-check">${t('addCheck')}</button></section>`}
      ${checks.length > 1 ? compare(checks) : ''}
      <section class="card" data-side="right"><p>${t('machineNote')}</p></section>
      <section class="card stack" data-side="right"><h2>${t('tape')}</h2>${tape.length ? tapeTable(tape) : h`<p class="muted">${t('tapeText')}</p>`}<button class="soft" data-do="new-tape">${icon('plus')}${t('addTape')}</button></section>
      <section class="card stack"><h2>${t('photos')}</h2><p class="muted">${t('photosText')}</p><div id="photos"></div><button class="soft" data-do="add-photo">${icon('plus')}${t('addPhoto')}</button><input type="file" accept="image/*" data-field="photo" hidden></section>`;
  },
  after() { loadPhotos(); },
  field(name, value, event) { if (name === 'photo') { const f = event.target.files[0]; event.target.value = ''; if (f) savePhoto(f); } if (name === 'a') { a = value; draw(); } if (name === 'b') { b = value; draw(); } },
  act(name, el) {
    const id = el.dataset.id;
    if (name === 'settings') open('settings');
    if (name === 'save-weight') { const v = readNumber($('[data-field=weight]').value); if (!v) return toast(t('needNumber')); if (v < 20 || v > 300) return toast(t('checkNumber')); put(`bw-${today()}`, 'weight', { date: today(), value: v }); toast(t('saved')); draw(); }
    if (name === 'range') { range = id; draw(); }
    if (name === 'part') { part = id; draw(); }
    if (name === 'new-check') checkForm();
    if (name === 'checks') checksSheet();
    if (name === 'new-tape') tapeForm();
    if (name === 'tape') tapeForm(get(id));
    if (name === 'weights') weightsSheet();
    if (name === 'tapes') tapesSheet();
    if (name === 'add-photo') $('[data-field=photo]').click();
    if (name === 'photo') showPhoto(id);
  },
};

// Without a photo of a man: a soft light shape
const SHAPE = h`<svg viewBox="0 0 100 200" aria-hidden="true"><g fill="none" stroke="#f6e6b6" stroke-linecap="round" stroke-linejoin="round"><circle cx="50" cy="27" r="9" fill="#f6e6b6"/><path stroke-width="27" d="M50 60v32"/><path stroke-width="10" d="M37 53 22 100M63 53l15 47"/><path stroke-width="14" d="M43 104 40 172M57 104l3 68"/></g></svg>`;
// The picture: in front the results, behind the change since the last check
function figure(side, values, caption) {
  // In the front picture the right arm of the person is on the left side
  const [one, two] = side === 'front' ? ['R', 'L'] : ['L', 'R'];
  const pins = [[`arm${one}`, PIN.armOne], [`arm${two}`, PIN.armTwo], ['trunk', PIN.trunk], [`leg${one}`, PIN.legOne], [`leg${two}`, PIN.legTwo]];
  return h`<figure class="figure">${people() === 'woman' ? h`<img src="img/covers/body-${side}.webp" alt="" width="600" height="1200">` : SHAPE}${pins.map(([k, [x, y]]) => h`<span class="pin ${values[k] ? '' : 'none'}" style="left:${x}%;top:${y}%" title="${t(`part-${k}`)}">${values[k] ?? ''}</span>`)}<figcaption>${caption}</figcaption></figure>`;
}
const partValue = (c, k, what) => c?.parts?.[k]?.[what] ?? null;
function checkCard(now, before) {
  const p = bodyParts(now), old = before ? bodyParts(before) : {}, some = PARTS.some(k => partValue(now, k, part) !== null);
  const values = Object.fromEntries(PARTS.map(k => [k, partValue(now, k, part) === null ? null : num(partValue(now, k, part), 1)]));
  const changes = Object.fromEntries(PARTS.map(k => [k, change(partValue(now, k, part), partValue(before, k, part))]));
  const rows = [['fatPct', p.fat, old.fat, '%'], ['fatKg', now.fatKg, before?.fatKg, t('kg')], ['musclePct', p.muscle, old.muscle, '%'], ['muscle', now.muscle, before?.muscle, t('kg')], ['weight', now.weight, before?.weight, t('kg')]].filter(r => r[1] !== null && r[1] !== undefined);
  return h`<section class="card stack"><div><h2>${t('bodyCheck')}</h2><p class="tiny">${long(now.date)}</p></div>
      ${pills('part', [['muscle', t('partMuscle')], ['fat', t('partFat')]], part)}
      <div class="figures">${figure('front', values, t('nowKg'))}${figure('back', changes, before ? t('changeSince', showDay(before.date, language())) : t('changeLater'))}</div>
      ${some ? h`<details><summary>${t('showTable')}</summary><table><thead><tr><th></th><th>${t('kg')}</th><th>${t('changeShort')}</th></tr></thead><tbody>${PARTS.map(k => h`<tr><td>${t(`part-${k}`)}</td><td>${values[k] ?? '–'}</td><td>${changes[k] ?? '–'}</td></tr>`)}</tbody></table></details>` : h`<p class="tiny">${t('noParts')}</p>`}</section>
    <section class="card stack" data-side="right"><h2>${t('whatIsIn')}</h2>${p.rest !== null ? h`<div class="parts-bar" role="img" aria-label="${t('partMuscle')} ${p.muscle}%, ${t('partFat')} ${p.fat}%, ${t('partRest')} ${p.rest}%"><i style="flex:${p.muscle};background:var(--c1)"></i><i style="flex:${p.fat};background:var(--c2)"></i><i style="flex:${p.rest};background:var(--line)"></i></div>
      <div class="legend"><span><i style="background:var(--c1)"></i>${t('partMuscle')} <b>${num(p.muscle, 1)}%</b></span><span><i style="background:var(--c2)"></i>${t('partFat')} <b>${num(p.fat, 1)}%</b></span><span><i style="background:var(--line)"></i>${t('partRest')} <b>${num(p.rest, 1)}%</b></span></div><p class="muted">${t('restText')}</p>` : h`<p class="muted">${t(p.fat !== null && p.muscle !== null ? 'checkNumbers' : 'needThree')}</p>`}
      ${rows.length ? h`<table><thead><tr><th></th><th>${t('now')}</th><th>${t('changeShort')}</th></tr></thead><tbody>${rows.map(([k, v, o, u]) => h`<tr><td>${t(`m-${k}`)}</td><td>${num(v, 1)} ${u}</td><td>${change(v, o) ?? '–'}</td></tr>`)}</tbody></table>` : ''}
      <button class="main" data-do="new-check">${icon('plus')}${t('addCheck')}</button><button class="soft" data-do="checks">${t('allChecks')}</button></section>`;
}
function compare(checks) {
  const find = id => checks.find(c => c.id === id), x = find(a) ?? checks.at(-2), y = find(b) ?? checks.at(-1);
  const line = (name, f) => { const v = f(x) ?? null, w = f(y) ?? null; return v === null && w === null ? null : h`<tr><td>${name}</td><td>${v === null ? '–' : num(v, 1)}</td><td>${w === null ? '–' : num(w, 1)}</td><td>${change(w, v) ?? '–'}</td></tr>`; };
  const day = c => showDay(c.date, language(), x.date.slice(0, 4) === y.date.slice(0, 4) ? { day: 'numeric', month: 'short' } : { month: 'short', year: '2-digit' });
  const table = rows => h`<table><thead><tr><th></th><th>${day(x)}</th><th>${day(y)}</th><th>${t('changeShort')}</th></tr></thead><tbody>${rows}</tbody></table>`;
  const choose = (id, now) => h`<label class="field">${t(id === 'a' ? 'firstCheck' : 'secondCheck')}<select data-field="${id}">${checks.map(c => h`<option value="${c.id}" ${c === now ? 'selected' : ''}>${showDay(c.date, language(), language() === 'ru' ? { day: '2-digit', month: '2-digit', year: '2-digit' } : { day: 'numeric', month: 'short', year: '2-digit' })}</option>`)}</select></label>`;
  const kg = name => `${name}, ${t('kg')}`, main = [line(kg(t('m-weight')), c => c.weight), line(t('m-fatPct'), fatPercent), line(kg(t('m-fatKg')), c => c.fatKg), line(t('m-musclePct'), c => musclePercent(c.muscle ?? null, c.weight)), line(kg(t('m-muscle')), c => c.muscle)].filter(Boolean);
  const parts = ['muscle', 'fat'].map(what => [what, PARTS.map(k => line(t(`part-${k}`), c => partValue(c, k, what))).filter(Boolean)]).filter(([, rows]) => rows.length);
  return h`<section class="card stack" data-side="right"><h2>${t('compare')}</h2><div class="pair">${choose('a', x)}${choose('b', y)}</div>${table(main)}
    ${parts.length ? h`<details><summary>${t('partsTitle')}</summary>${parts.map(([what, rows]) => h`<h3 class="over-table">${kg(t(what === 'fat' ? 'partFat' : 'partMuscle'))}</h3>${table(rows)}`)}</details>` : ''}</section>`;
}

// ---------- forms: every field can stay empty, only the date is needed ----------
const box = (id, label, value) => h`<label class="field">${label}<input inputmode="decimal" autocomplete="off" data-field="${id}" value="${value === null || value === undefined ? '' : num(value)}" placeholder="–"></label>`;
const dateBox = value => h`<label class="field">${t('date')}<input type="date" data-field="date" value="${value}" max="${today()}"></label>`;
function readForm(me) { return Object.fromEntries([...me.box.querySelectorAll('input[data-field]')].map(i => [i.dataset.field, i.type === 'date' ? i.value : readNumber(i.value)])); }
const wrongText = me => [...me.box.querySelectorAll('input[inputmode]')].some(i => i.value.trim() && readNumber(i.value) === null);
// The name of the first number that cannot be right (a typing mistake), or null
function oddNumber(f) {
  if (f.weight !== null && (f.weight < 20 || f.weight > 300)) return t('m-weight');
  if (f.fatPct > 100) return t('m-fatPct');
  const most = f.weight ?? 300;
  if (f.fatKg > most || (f.weight && f.fatKg !== null && f.fatPct !== null && Math.abs(f.fatKg / f.weight * 100 - f.fatPct) > 3)) return t('m-fatKg');
  if (f.muscle > most) return t('m-muscle');
  for (const k of PARTS) if (f[`${k}.muscle`] > most || f[`${k}.fat`] > most) return t(`part-${k}`);
  const fat = f.fatPct ?? (f.weight && f.fatKg !== null ? f.fatKg / f.weight * 100 : 0);
  return f.weight && f.muscle !== null && fat + f.muscle / f.weight * 100 > 100 ? t('m-muscle') : null;
}
function checkForm(old = null) {
  const c = old ?? { date: today() };
  sheet({
    form: true, title: t(old ? 'change' : 'addCheck'),
    view: () => h`<p class="muted">${t('checkFormText')}</p>${dateBox(c.date)}<div class="pair">${box('weight', `${t('m-weight')}, ${t('kg')}`, c.weight)}${box('fatPct', `${t('m-fatPct')}`, c.fatPct)}${box('fatKg', `${t('m-fatKg')}, ${t('kg')}`, c.fatKg)}${box('muscle', `${t('m-muscle')}, ${t('kg')}`, c.muscle)}</div><p class="muted">${t('skeletalNote')}</p>
      <details ${c.parts ? 'open' : ''}><summary>${t('partsTitle')}</summary><div class="stack">${PARTS.map(k => h`<h3>${t(`part-${k}`)}</h3><div class="pair">${box(`${k}.muscle`, `${t('partMuscle')}, ${t('kg')}`, partValue(c, k, 'muscle'))}${box(`${k}.fat`, `${t('partFat')}, ${t('kg')}`, partValue(c, k, 'fat'))}</div>`)}</div></details>
      <button class="main" data-do="save">${t('save')}</button>`,
    act(_, __, me) {
      const f = readForm(me), values = Object.entries(f).filter(([k]) => k !== 'date');
      if (!f.date || f.date > today()) return toast(t('needDate'));
      if (wrongText(me)) return toast(t('checkNumbers'));
      const wrong = oddNumber(f); if (wrong) return toast(t('checkThis', wrong));
      if (values.every(([, v]) => v === null)) return toast(t('needNumber'));
      const parts = Object.fromEntries(PARTS.map(k => [k, { muscle: f[`${k}.muscle`], fat: f[`${k}.fat`] }]).filter(([, v]) => v.muscle !== null || v.fat !== null));
      const id = old?.id ?? newId('bc');
      put(id, 'check', { id, date: f.date, weight: f.weight, fatPct: f.fatPct, fatKg: f.fatKg, muscle: f.muscle, ...(Object.keys(parts).length && { parts }) });
      me.close(); toast(t('saved')); draw();
    },
  });
}
function rowsSheet(title, rows, onOpen, onDelete) {
  sheet({
    title, view: () => h`<div class="list">${rows().map(r => h`<div class="item"><button class="grow" data-do="open" data-id="${r.id}" ${onOpen ? '' : 'disabled'}><b>${long(r.date)}</b><span class="muted num">${r.text}</span></button><button class="glass" data-do="delete" data-id="${r.id}" aria-label="${t('delete')}">${icon('trash')}</button></div>`)}</div>`,
    async act(name, el, me) {
      if (name === 'open') { me.close(); onOpen(el.dataset.id); }
      if (name === 'delete' && await ask(t('delete'), t('deleteEntry'), t('delete'))) { onDelete(el.dataset.id); if (rows().length) me.draw(); else me.close(); draw(); }
    },
  });
}
const checksSheet = () => rowsSheet(t('allChecks'), () => list('check').sort(byDate).reverse().map(c => ({ id: c.id, date: c.date, text: [c.weight && `${num(c.weight, 1)} ${t('kg')}`, fatPercent(c) !== null && `${t('partFat')} ${num(fatPercent(c), 1)}%`, c.muscle && `${t('partMuscle')} ${num(c.muscle, 1)} ${t('kg')}`].filter(Boolean).join(' · ') })), id => checkForm(get(id)), remove);
const weightsSheet = () => rowsSheet(t('allEntries'), () => list('weight').sort(byDate).reverse().map(w => ({ id: `bw-${w.date}`, date: w.date, text: `${num(w.value)} ${t('kg')}` })), null, remove);
const tapesSheet = () => rowsSheet(t('allTape'), () => list('tape').sort(byDate).reverse().map(c => ({ id: c.id, date: c.date, text: TAPE.filter(k => c[k]).map(k => `${t(`tape-${k}`)} ${num(c[k], 1)}`).join(' · ') })), id => tapeForm(get(id)), remove);
function tapeTable(tape) {
  const now = tape.at(-1), old = tape.at(-2);
  return h`<p class="muted">${long(now.date)}</p><table><tbody>${TAPE.filter(k => now[k]).map(k => h`<tr><td>${t(`tape-${k}`)}</td><td>${num(now[k], 1)} ${t('cm')}</td><td>${change(now[k], old?.[k]) ?? '–'}</td></tr>`)}</tbody></table><button class="link" data-do="tape" data-id="${now.id}">${t('change')}</button>${tape.length > 1 ? h`<button class="link" data-do="tapes">${t('allTape')}</button>` : ''}`;
}
function tapeForm(old = null) {
  const c = old ?? { date: today() };
  sheet({
    form: true, title: t('tape'), view: () => h`${dateBox(c.date)}<div class="pair">${TAPE.map(k => box(k, `${t(`tape-${k}`)}, ${t('cm')}`, c[k]))}</div><button class="main" data-do="save">${t('save')}</button>${old ? h`<button class="soft danger" data-do="delete">${icon('trash')}${t('delete')}</button>` : ''}`,
    async act(name, _, me) {
      if (name === 'delete') { if (await ask(t('delete'), t('deleteEntry'), t('delete'))) { remove(old.id); me.close(); draw(); } return; }
      const f = readForm(me);
      if (!f.date || f.date > today()) return toast(t('needDate'));
      if (wrongText(me)) return toast(t('checkNumbers'));
      if (TAPE.every(k => f[k] === null)) return toast(t('needNumber'));
      const wrong = TAPE.find(k => f[k] !== null && (f[k] < 10 || f[k] > 300)); if (wrong) return toast(t('checkThis', t(`tape-${wrong}`)));
      const id = old?.id ?? newId('bt'); put(id, 'tape', { id, ...f }); me.close(); toast(t('saved')); draw();
    },
  });
}

// ---------- photos: smaller copies, only on this device ----------
async function savePhoto(file) {
  try {
    const url = URL.createObjectURL(file), img = new Image();
    img.src = url; await img.decode();
    const k = Math.min(1, 1400 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    URL.revokeObjectURL(url);
    const blob = await new Promise(done => c.toBlob(done, 'image/jpeg', .86));
    await putPhoto({ id: newId('p'), date: today(), blob });
    toast(t('saved')); loadPhotos();
  } catch (error) { console.error(error); toast(t('photoWrong')); }
}
function showPhoto(id) {
  const n = pictures.findIndex(p => p.id === id); if (n < 0) return;
  sheet({
    title: long(pictures[n].date), view: () => h`<img src="${urls[n]}" alt=""><button class="soft danger" data-do="delete">${icon('trash')}${t('delete')}</button>`,
    async act(_, __, me) { if (await ask(t('delete'), t('deleteEntry'), t('delete'))) { await removePhoto(id); me.close(); loadPhotos(); } },
  });
}
