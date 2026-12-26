// Small building blocks for all pages: safe HTML, icons, sheets, number boxes, messages
import { t, num, exName } from './text.js';
import { LIBRARY } from './exercises.js';

// h`<b>${text}</b>`: every value is made safe. Only h`...` inside h`...` stays HTML.
class Html { constructor(s) { this.s = s; } toString() { return this.s; } }
const safe = x => x instanceof Html ? x.s : Array.isArray(x) ? x.map(safe).join('') : x === null || x === undefined || x === false ? ''
  : String(x).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export const h = (parts, ...values) => new Html(parts.reduce((out, p, i) => out + safe(values[i - 1]) + p));
export const $ = (q, root = document) => root.querySelector(q);

// ---------- icons: simple ones, only so that the buttons can be understood ----------
const I = {
  today: '<path class="line" d="M4 10.500 12 4l8 6.500V19a1 1 0 0 1-1 1h-4.500v-5.500h-5V20H5a1 1 0 0 1-1-1Z"/>',
  plan: '<path class="line" d="M5 5h14a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1ZM8 10h8M8 14h5"/>',
  skills: '<circle class="line" cx="12" cy="17.300" r="2.200"/><path class="line" d="M7 20.500V14.500L12 11l5 3.500v6M12 11 7.500 3.500M12 11l4.500-7.500"/>',
  progress: '<path class="line" d="M4 19.500h16M6.500 16v-4M12 16V5M17.500 16V9"/>',
  body: '<circle class="line" cx="12" cy="7" r="3.500"/><path class="line" d="M4.500 20.500c.3-4.800 3.200-7 7.500-7s7.200 2.200 7.500 7"/>',
  cog: '<path class="line" d="M10.21 5.34 10.45 2.73 13.55 2.73 13.79 5.34 15.45 6.02 17.46 4.35 19.65 6.54 17.98 8.55 18.66 10.21 21.27 10.45 21.27 13.55 18.66 13.79 17.98 15.45 19.65 17.46 17.46 19.65 15.45 17.98 13.79 18.66 13.55 21.27 10.45 21.27 10.21 18.66 8.55 17.98 6.54 19.65 4.35 17.46 6.02 15.45 5.34 13.79 2.73 13.55 2.73 10.45 5.34 10.21 6.02 8.55 4.35 6.54 6.54 4.35 8.55 6.02Z"/><circle class="line" cx="12" cy="12" r="2.900"/>',
  gear: '<path class="line" d="M4 8h8M17 8h3M4 16h3M12 16h8"/><circle class="line" cx="14.500" cy="8" r="2.300"/><circle class="line" cx="9.500" cy="16" r="2.300"/>',
  back: '<path class="line" d="M14.500 5.500 8 12l6.500 6.500"/>', next: '<path class="line" d="M9.500 5.500 16 12l-6.500 6.500"/>', close: '<path class="line" d="m6.500 6.500 11 11m0-11-11 11"/>',
  arrow: '<path class="line" d="M4.500 12h15M13.500 6l6 6-6 6"/>', up: '<path class="line" d="M6 18 18 6M8.500 6H18v9.500"/>',
  plus: '<path class="line" d="M12 5v14M5 12h14"/>', minus: '<path class="line" d="M5 12h14"/>', check: '<path class="line" d="m5 12.500 4.600 4.600L19 7.500"/>',
  swap: '<path class="line" d="M4 9h14l-3.500-3.500M20 15H6l3.500 3.500"/>', skip: '<path d="M5 6.300v11.400c0 1 1 1.600 1.900 1l8-5.600v4.700a1.400 1.400 0 0 0 2.800 0V6.200a1.400 1.400 0 0 0-2.800 0v4.700l-8-5.600c-.8-.6-1.900 0-1.900 1Z"/>',
  note: '<path fill-rule="evenodd" d="M6 3h12a3 3 0 0 1 3 3v8.500L14.500 21H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3Zm2 5a1.100 1.100 0 1 0 0 2.200h8A1.100 1.100 0 1 0 16 8Zm0 4.600a1.100 1.100 0 1 0 0 2.200h3.500a1.100 1.100 0 1 0 0-2.200Z"/>',
  care: '<path fill-rule="evenodd" d="M12 20.700c-.6 0-1.200-.2-1.700-.7C6 16.400 2.500 13.300 2.500 9.100 2.500 6 4.900 3.600 7.900 3.600c1.600 0 3.100.7 4.100 1.900a5.400 5.400 0 0 1 4.100-1.900c3 0 5.400 2.400 5.400 5.500 0 4.200-3.500 7.300-7.800 10.900-.5.5-1.100.7-1.700.7ZM12 8a1.100 1.100 0 0 0-1.100 1.100v1.500H9.400a1.100 1.100 0 1 0 0 2.200h1.500v1.500a1.100 1.100 0 1 0 2.200 0v-1.500h1.500a1.100 1.100 0 1 0 0-2.200h-1.500V9.100A1.100 1.100 0 0 0 12 8Z"/>',
  play: '<path d="M7 5.200v13.600c0 1.200 1.300 1.900 2.300 1.300l10.500-6.800a1.500 1.500 0 0 0 0-2.600L9.300 3.900C8.300 3.300 7 4 7 5.200Z"/>', pause: '<rect x="6" y="4.500" width="4.400" height="15" rx="2"/><rect x="13.600" y="4.500" width="4.400" height="15" rx="2"/>',
  grip: '<circle cx="9" cy="6" r="1.700"/><circle cx="15" cy="6" r="1.700"/><circle cx="9" cy="12" r="1.700"/><circle cx="15" cy="12" r="1.700"/><circle cx="9" cy="18" r="1.700"/><circle cx="15" cy="18" r="1.700"/>',
  trash: '<path d="M9.500 3h5a1.500 1.500 0 0 1 1.500 1.500V5h3.200a1.200 1.200 0 0 1 0 2.400H4.800a1.200 1.200 0 0 1 0-2.400H8v-.5A1.500 1.500 0 0 1 9.500 3ZM5.800 9h12.400l-.8 9.300A3 3 0 0 1 14.400 21H9.600a3 3 0 0 1-3-2.700Z"/>',
  undo: '<path class="line" d="M8.500 5 4.500 9l4 4M5 9h9a5 5 0 0 1 0 10h-3"/>', copy: '<path d="M10 8h8a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3h-8a3 3 0 0 1-3-3v-7a3 3 0 0 1 3-3Z"/><path d="M6 3h7a3 3 0 0 1 3 3H9a4 4 0 0 0-4 4v5.800A3 3 0 0 1 3 13V6a3 3 0 0 1 3-3Z"/>',
  timer: '<path fill-rule="evenodd" d="M9.800 1.500h4.400a1.100 1.100 0 1 1 0 2.200h-1.100v1a8.600 8.600 0 1 1-2.200 0v-1H9.800a1.100 1.100 0 1 1 0-2.200ZM12 8a1.200 1.200 0 0 0-1.200 1.200v4.300a1.200 1.200 0 0 0 2.400 0V9.200A1.200 1.200 0 0 0 12 8Z"/>',
  star: '<path d="M10.600 3.400a1.600 1.600 0 0 1 2.800 0l2 4 4.500.7a1.600 1.600 0 0 1 .9 2.700l-3.200 3.100.7 4.500a1.600 1.600 0 0 1-2.300 1.600L12 17.900 8 20a1.600 1.600 0 0 1-2.300-1.600l.7-4.500-3.200-3.100a1.600 1.600 0 0 1 .9-2.700l4.500-.7Z"/>',
  book: '<path class="line" d="M12 6.500C10 5 7 4.500 4 4.800V18.500c3-.3 6 .2 8 1.700 2-1.500 5-2 8-1.700V4.800c-3-.3-6 .2-8 1.700Zm0 0v13.500"/>',
};
export const icon = (name, more = '') => new Html(`<svg class="icon ${more}" viewBox="0 0 24 24" aria-hidden="true">${I[name]}</svg>`);

// ---------- pictures ----------
// One photo for every exercise (img/ex/...), all from one photo shoot. How they are made: DESIGN.md
export const art = file => new Html(`<img class="art" src="img/ex/${file}.webp" alt="" width="880" height="660" loading="lazy" decoding="async">`);
export const picture = e => art(LIBRARY[e.id] ? e.id : 'own-exercise');
export const thumb = e => h`<span class="thumb">${picture(e)}</span>`;
export const nameOf = e => exName(e.id, e.own ? e : null);

// ---------- buttons and boxes ----------
// A laptop has a wide window: other photos (img/wide) and its own layout (css/laptop.css)
export const laptop = matchMedia('(min-width: 1000px)');
export const glass = (act, name, label, data = '') => h`<button class="glass" data-do="${act}" data-id="${data}" aria-label="${label}" title="${label}">${icon(name)}</button>`;
export const pills = (act, options, now, more = '') => h`<div class="pills ${more}" role="group">${options.map(([id, label]) => h`<button class="pill ${id === now ? 'on' : ''}" data-do="${act}" data-id="${id}" aria-pressed="${String(id === now)}">${label}</button>`)}</div>`;
const wide = text => Math.max(1, String(text).replace(/[.,]/g, '').length + (/[.,]/.test(text) ? .45 : 0)); // the box is as wide as its number
// A number with big - and + buttons. You can also tap the number and type.
export const stepper = ({ id, value, step = 1, min = 0, max = 999, label, unit = '', big = false, typed = false }) => h`
  <div class="stepper ${big ? 'tall' : ''}" data-step="${step}" data-min="${min}" data-max="${max}" ${typed ? 'data-typed' : ''}>
    <button type="button" data-turn="-1" aria-label="${label}: ${t('less')}">${icon('minus')}</button>
    <label><span class="step-label">${label}</span><input data-field="${id}" inputmode="decimal" autocomplete="off" enterkeyhint="done" value="${value === null || value === undefined ? '' : num(value)}" placeholder="–" style="--len:${wide(value === null || value === undefined ? '' : num(value))}">${unit && h`<span class="unit">${unit}</span>`}</label>
    <button type="button" data-turn="1" aria-label="${label}: ${t('more')}">${icon('plus')}</button>
  </div>`;
export const readNumber = text => { const n = Number(String(text).replace(/\s/g, '').replace(',', '.')); return String(text).trim() === '' || !Number.isFinite(n) || n < 0 ? null : Math.round(n * 100) / 100; };

function turn(box, way) {
  const input = $('input', box), { step, min, max } = box.dataset, s = Number(step);
  const now = readNumber(input.value);
  if (now === null && 'typed' in box.dataset) return input.focus(); // no number yet: you type it, the app does not guess
  let n = now === null ? (way > 0 ? Math.max(Number(min), s) : Number(min)) : Math.round((now + way * s) * 100) / 100;
  n = Math.min(Number(max), Math.max(Number(min), n));
  input.value = num(n);
  input.style.setProperty('--len', wide(input.value));
  input.dispatchEvent(new Event('change', { bubbles: true }));
}
// A typing mistake, for example 4750 kg: the old number comes back. This runs before the pages hear about the change.
// The same tap must not press "Save": then the old number would be saved as a new one
let refused = 0;
document.addEventListener('click', event => { if (Date.now() - refused < 700) { event.stopPropagation(); event.preventDefault(); } refused = 0; }, true);
document.addEventListener('change', event => {
  const input = event.target; if (!input.matches?.('.stepper input')) return;
  const n = readNumber(input.value), { min, max } = input.closest('.stepper').dataset;
  if (n !== null && (n > Number(max) || n < Number(min))) { refused = Date.now(); event.stopPropagation(); input.value = input.dataset.good ?? input.defaultValue; input.style.setProperty('--len', wide(input.value)); toast(t('checkNumber')); } else input.dataset.good = input.value;
}, true);
// Hold the button to change the number fast
let hold;
const stop = () => { clearTimeout(hold); hold = null; };
document.addEventListener('pointerdown', event => {
  const button = event.target.closest?.('[data-turn]');
  if (!button) return;
  const box = button.closest('.stepper'), way = Number(button.dataset.turn);
  let wait = 420;
  const again = () => { if (!box.isConnected) return stop(); button.dataset.held = '1'; turn(box, way); wait = Math.max(70, wait * .7); hold = setTimeout(again, wait); };
  hold = setTimeout(again, wait);
});
for (const e of ['pointerup', 'pointercancel', 'blur']) addEventListener(e, stop);
document.addEventListener('click', event => {
  const button = event.target.closest?.('[data-turn]');
  if (!button) return;
  if (button.dataset.held) delete button.dataset.held; else turn(button.closest('.stepper'), Number(button.dataset.turn));
});
document.addEventListener('input', event => { if (event.target.matches?.('.stepper input')) event.target.style.setProperty('--len', wide(event.target.value)); });
document.addEventListener('focusin', event => { if (event.target.matches?.('.stepper input')) setTimeout(() => event.target.select?.(), 0); });
document.addEventListener('keydown', event => { if (event.key === 'Enter' && event.target.matches?.('.stepper input') && !laptop.matches) event.target.blur(); });
// On a laptop: the arrows change the number, and Enter goes to the next place. After the last box of a window Enter presses its big button; on a page it only goes to the button
document.addEventListener('keydown', event => {
  const input = event.target; if (!laptop.matches || event.isComposing || !input.matches?.('input:not([type=checkbox], [type=date], [type=file], [type=search])')) return;
  if (['ArrowUp', 'ArrowDown'].includes(event.key) && input.matches('.stepper input')) { event.preventDefault(); turn(input.closest('.stepper'), event.key === 'ArrowUp' ? 1 : -1); document.activeElement.select?.(); }
  if (event.key === 'Enter') { event.preventDefault(); if (!event.repeat) nextPlace(input); } // without preventDefault the same key also presses the next button
});
function nextPlace(input) {
  const id = input.dataset.field, box = input.closest('.sheet') ?? document, inSet = input.closest('.set');
  input.blur(); // now the page hears about the new number and can be drawn again, so the next place is looked up after it
  const all = [...box.querySelectorAll('input, select, textarea, button, summary')].filter(x => x.offsetParent && !x.matches('[data-turn], [type=file], [data-do=unknown], :disabled'));
  const at = all.findIndex(x => x.dataset.field === id), next = at < 0 ? null : all[at + 1], main = box === document ? $('.main', input.closest('.card') ?? document) ?? $('#dock .main') : $('.main', box);
  if (inSet) return (next?.matches('.set.now input') ? next : $('[data-do=felt]') ?? $('#dock .main'))?.focus(); // a new exercise: first "How did it feel?"
  if (next?.matches('input, select, textarea, summary')) return next.focus();
  if (next?.matches('.pill')) return ($('.pill.on', next.parentElement) ?? next).focus(); // on the answer that is chosen now: Enter changes nothing
  if (next && next === main && box !== document) return main.click();
  (main ?? all[at])?.focus(); // never on another button, for example "Reset"
}
// A key that is held down does not press the same button again and again (only + and − may)
document.addEventListener('keydown', event => { if (laptop.matches && event.repeat && event.key === 'Enter' && event.target.closest?.('button:not([data-turn])')) event.preventDefault(); }, true);

// ---------- short message ----------
let gone;
export function toast(text, action = null) { // action: { label, run }, one button, for example "Undo"
  const box = $('#toast');
  box.textContent = text;
  if (action) { const b = document.createElement('button'); b.textContent = action.label; b.onclick = () => { box.classList.remove('on'); action.run(); }; box.append(b); }
  box.classList.toggle('act', Boolean(action));
  box.classList.add('on');
  if (box.showPopover) { try { box.hidePopover(); } catch { /* closed */ } try { box.showPopover(); } catch { /* old phone */ } }
  clearTimeout(gone);
  gone = setTimeout(() => box.classList.remove('on'), action ? 6500 : 3200);
}

// "Undo" in the message is only for the last change: a new change or another page takes the message away
export const hideToast = () => { const box = $('#toast'); if (box.classList.contains('act')) box.classList.remove('on'); };

// ---------- sheet: a window from the bottom ----------
// view() returns HTML. act(name, element, sheet) answers the buttons, input(field, value, sheet) the boxes.
export function sheet({ title, view, act = () => {}, input = () => {}, closed = () => {}, wide = false, outside = null, form = false }) { // form: after the first change only × or "Save" closes it, a wrong tap outside loses nothing
  const box = document.createElement('dialog');
  box.className = `sheet ${wide ? 'wide' : ''}`;
  let ended = false, touched = false;
  const end = () => { if (ended) return; ended = true; box.remove(); closed(); };
  const me = {
    box,
    draw() {
      const top = $('.sheet-body', box)?.scrollTop ?? 0;
      const was = box.contains(document.activeElement) ? document.activeElement : null, focus = was?.dataset?.field ?? null, pressed = laptop.matches ? was?.dataset?.do : null, id = was?.dataset?.id;
      box.innerHTML = h`<div class="sheet-top"><h2>${typeof title === 'function' ? title() : title}</h2>${glass('close', 'close', t('close'))}</div><div class="sheet-body">${view()}</div>`;
      $('.sheet-body', box).scrollTop = top;
      if (focus) box.querySelector(`[data-field="${CSS.escape(focus)}"]`)?.focus();
      else if (pressed) [...box.querySelectorAll(`[data-do="${pressed}"]`)].find(b => b.dataset.id === id)?.focus({ preventScroll: true }); // the same button keeps the keyboard
      if (laptop.matches) $('[role=alert]', box)?.scrollIntoView({ block: 'nearest' });
    },
    close() { box.close(); end(); },
  };
  box.addEventListener('click', event => {
    const button = event.target.closest('[data-do]');
    if (outside && !button) return outside(me); // the hold timer: a tap anywhere stops it, and a tap outside never throws the result away
    if (event.target === box) return form && touched ? undefined : me.close(); // a tap outside
    if (!button) return;
    if (button.dataset.do === 'close') return me.close();
    touched = true; act(button.dataset.do, button, me);
  });
  const change = event => { const f = event.target.dataset.field; if (f) input(f, event.target.type === 'checkbox' ? event.target.checked : event.target.value, me, event.type); };
  box.addEventListener('change', change);
  box.addEventListener('input', event => { touched = true; if (event.target.matches('[data-live]')) change(event); });
  box.addEventListener('submit', event => event.preventDefault());
  box.addEventListener('close', end); // also the back button and Esc
  document.body.append(box);
  me.draw();
  box.showModal();
  if (laptop.matches) $(form ? '.sheet-body :is(input:not([type=date], [type=checkbox], [type=file]), textarea)' : '.sheet-body [type=search]', box)?.focus(); // you can type at once
  return me;
}
// A question with two answers. Returns true or false.
export const ask = (title, text, yes, no = t('cancel')) => new Promise(done => {
  let answer = false;
  sheet({
    title, view: () => h`<p class="say">${text}</p><div class="stack"><button class="main" data-do="yes">${yes}</button><button class="soft" data-do="close">${no}</button></div>`,
    act(name, _, me) { if (name === 'yes') { answer = true; me.close(); } }, closed: () => done(answer),
  });
});

// Gives a file to the person: the share window on a phone, a download on a computer
export async function giveFile(file) {
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return true; } catch (error) { if (error.name === 'AbortError') return false; }
  }
  const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: file.name });
  document.body.append(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
  return true;
}
