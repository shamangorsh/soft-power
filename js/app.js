// Starts the app and shows the pages
import * as db from './db.js';
import { settings, profile, loadUndo, followRules, openWorkout } from './store.js';
import { t, setLang, language } from './text.js';
import { h, icon, $, toast, hideToast, laptop } from './ui.js';
import { startSync } from './sync.js';
import { checkRest } from './timer.js';
import start, { loadDraft } from './start.js';
import today from './today.js';
import workout from './workout.js';
import plan from './plan.js';
import library from './library.js';
import skills from './skills.js';
import progress from './progress.js';
import body from './body.js';
import settingsPage, { loadBefore } from './settings.js';

const PAGES = { start, today, workout, plan, library, skills, progress, body, settings: settingsPage };
const TABS = ['today', 'plan', 'skills', 'progress', 'body'];
const COVERS = ['plan', 'skills', 'progress', 'body', 'library', 'settings'];
let shown = '';
let problem = false;

function look() {
  const s = settings();
  setLang(s.lang ?? (navigator.language?.startsWith('ru') ? 'ru' : 'en'));
  document.documentElement.lang = language();
  const dark = s.theme === 'dark' || (s.theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
}
const where = () => { const [name, arg] = location.hash.slice(1).split('/'); return { name: profile() ? (PAGES[name] ? name : 'today') : 'start', arg: arg ? decodeURIComponent(arg) : null }; };

// The script title of a page stays between its two round buttons: a long name gets smaller letters
const fitTitle = root => {
  const title = root.querySelector('.top div.title-pill'); if (!title) return;
  const fit = () => { title.style.fontSize = ''; const wide = title.scrollWidth, room = title.clientWidth - 8; if (wide > room) title.style.fontSize = `${Math.floor(46 * room / (wide + 6))}px`; };
  fit(); document.fonts?.ready.then(fit);
};
// On a laptop most pages have two columns. A block with data-side="right" stands in the right one, "wide" goes over both, the others stand left
const twoColumns = root => {
  if (!laptop.matches || !['plan', 'skills', 'progress', 'body', 'settings'].includes(root.dataset.cover)) return;
  const make = side => Object.assign(document.createElement('div'), { className: `col ${side}` }), left = make('left'), right = make('right');
  const hero = root.querySelector('.skill-hero'), up = root.querySelector('.level-up'); if (hero && up) hero.after(up); // START stays on the first screen
  for (const x of [...root.children]) {
    if (x.dataset.side === 'wide' || x.matches('.top, .pills.four, .level-up, .skill-hero')) continue;
    if (!left.isConnected) x.before(left, right);
    (x.dataset.side === 'right' ? right : left).append(x);
  }
};
let current = null;
export function draw() {
  look();
  const { name, arg } = where(), page = PAGES[name], root = $('#page');
  current = { page, arg };
  const same = shown === location.hash + name, y = scrollY;
  const field = document.activeElement?.closest?.('#page') ? document.activeElement.dataset.field : null, spot = same ? spotNow() : null;
  document.title = 'Soft Power';
  root.className = page.frame ?? '';
  if (COVERS.includes(name)) root.dataset.cover = name; else delete root.dataset.cover; // the photo behind the title
  root.innerHTML = `${problem ? h`<div class="card" data-side="wide"><h3>${t('notSaved')}</h3><p class="muted">${t('notSavedHow')}</p></div>` : ''}${page.view(arg)}`; twoColumns(root);
  $('meta[name=theme-color]').content = getComputedStyle(document.documentElement).getPropertyValue('--page').trim(); // the top bar of the phone
  drawDock();
  const bar = $('#bar');
  bar.hidden = Boolean(page.frame);
  bar.setAttribute('aria-label', t('menu'));
  bar.innerHTML = TABS.map(x => h`<a href="#${x}" ${x === name ? h`aria-current="page"` : ''}>${icon(x)}<span>${t(`tab-${x}`)}</span></a>`).join('')
    + ['library', 'settings'].map(x => h`<a class="more" href="#${x}" ${x === name ? h`aria-current="page"` : ''}><span>${t(x)}</span></a>`).join('') + h`<span class="brand" aria-hidden="true">Soft Power</span>`; // the last three: only on a laptop
  fitTitle(root); page.after?.(root, arg);
  if (same) scrollTo(0, y); else { scrollTo(0, 0); page.shown?.(); }
  if (field) root.querySelector(`[data-field="${CSS.escape(field)}"]`)?.focus({ preventScroll: true }); else backTo(spot);
  shown = location.hash + name;
}
// The page is drawn again after a tap. The same button gets the focus back (for keyboards and screen readers)
function spotNow() { const b = document.activeElement?.closest?.('#page [data-do], #dock [data-do]'); return b ? { box: b.closest('#dock') ? '#dock' : '#page', name: b.dataset.do, id: b.dataset.id ?? '', at: [...b.closest('#dock, #page').querySelectorAll(`[data-do="${b.dataset.do}"]`)].indexOf(b) } : null; }
function backTo(spot) {
  if (!spot || document.activeElement !== document.body) return;
  const all = [...document.querySelectorAll(`${spot.box} [data-do="${spot.name}"]`)];
  (all.find(b => (b.dataset.id ?? '') === spot.id) ?? (spot.box === '#dock' ? $('#dock .main') : all[spot.at]))?.focus({ preventScroll: true });
}
export function drawDock() {
  const spot = spotNow();
  const dock = current.page.dock?.(current.arg) ?? '', box = $('#dock');
  box.hidden = !String(dock); box.innerHTML = dock; if (spot?.box === '#dock') backTo(spot);
}
export const open = hash => { if (location.hash === `#${hash}`) draw(); else location.hash = hash; };

for (const box of [$('#page'), $('#dock')]) {
  box.addEventListener('click', event => {
    const button = event.target.closest('[data-do]');
    if (button && !button.disabled) current.page.act?.(button.dataset.do, button, current.arg);
  });
  const change = event => { const f = event.target.dataset.field; if (f) current.page.field?.(f, event.target.type === 'checkbox' ? event.target.checked : event.target.value, event); };
  box.addEventListener('change', change);
  box.addEventListener('input', event => { if (event.target.matches('[data-live]')) change(event); });
}
addEventListener('hashchange', () => { document.querySelectorAll('dialog[open]').forEach(d => d.close()); hideToast(); draw(); });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => draw());
laptop.addEventListener('change', () => draw()); // the window got wide or narrow: other photos
// The day can change while the app sleeps
let day = new Date().toDateString();
document.addEventListener('visibilitychange', () => { const now = new Date().toDateString(); if (document.visibilityState === 'visible' && now !== day) { day = now; draw(); } });
// The end of the rest: a sound on every page, and a short message when the timer itself is not on the screen
setInterval(() => { const over = checkRest(); if (over && (current?.page !== workout || current.arg)) toast(t('restOver')); current?.page.tick?.(over); }, 250);

db.hooks.failed = () => { if (!problem) { problem = true; if (current) draw(); } };
await db.open();
await Promise.all([loadUndo(), loadDraft(), loadBefore()]);
followRules();
if (openWorkout() && !location.hash) history.replaceState(null, '', '#workout');
draw();
startSync(draw);

// ---------- offline ----------
// On this PC (localhost) the offline copy is off, so changes show at once. Open "/?offline" to test it.
const local = ['localhost', '127.0.0.1'].includes(location.hostname) && !location.search.includes('offline');
if ('serviceWorker' in navigator && !local) {
  const fresh = worker => worker.postMessage('use-new-version');
  let reloading = false;
  const had = Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !reloading) { reloading = true; location.reload(); } });
  navigator.serviceWorker.register('sw.js').then(reg => {
    if (reg.waiting && had) return fresh(reg.waiting); // a new version is ready since last time
    reg.addEventListener('updatefound', () => { const w = reg.installing; w?.addEventListener('statechange', () => { if (w.state === 'installed' && had) toast(t('newVersion')); }); });
  }).catch(error => console.warn('Offline mode is off:', error.message));
}
navigator.storage?.persist?.().catch(() => {}); // ask the phone not to delete the data
