// Sound, vibration, the rest timer and the stopwatch for holds
import { settings } from './store.js';
import { h, icon, $, sheet, laptop } from './ui.js';
import { t, num } from './text.js';
import { clock } from './time.js';

// ---------- sound: short soft notes, no files ----------
let audio;
export function wakeSound() { // the phone allows sound only after a tap
  if (!settings().sound) return;
  try {
    audio ??= new (window.AudioContext ?? window.webkitAudioContext)();
    if (navigator.audioSession) navigator.audioSession.type = 'transient'; // plays over your music
    if (audio.state !== 'running') audio.resume();
  } catch { /* no sound on this phone */ }
}
function note(pitch, at = 0, length = .16, loud = .32) {
  if (!audio || audio.state !== 'running' || !settings().sound) return;
  const o = audio.createOscillator(), g = audio.createGain(), start = audio.currentTime + at;
  o.type = 'triangle'; o.frequency.value = pitch;
  g.gain.setValueAtTime(0, start); g.gain.linearRampToValueAtTime(loud, start + .012); g.gain.exponentialRampToValueAtTime(.001, start + length);
  o.connect(g).connect(audio.destination); o.start(start); o.stop(start + length + .02);
}
const shake = pattern => { if (settings().vibrate) navigator.vibrate?.(pattern); };
export const tick = () => { note(660); shake(30); };
export const go = () => { note(990, 0, .35); shake(120); };
export const ring = () => { note(784, 0, .22); note(988, .18, .22); note(1319, .36, .5); shake([180, 90, 180]); };

// ---------- the screen stays on during a workout ----------
let lock = null, wanted = false;
export async function keepScreen(on) {
  wanted = on;
  if (!on) { lock?.release().catch(() => {}); lock = null; return; }
  if (lock || document.visibilityState !== 'visible') return;
  try { lock = await navigator.wakeLock?.request('screen') ?? null; lock?.addEventListener('release', () => { lock = null; }); } catch { lock = null; }
}
document.addEventListener('visibilitychange', () => { if (wanted) keepScreen(true); });

// ---------- rest timer: it keeps the end time, so it is right after the phone sleeps ----------
const KEY = 'soft-power-rest';
let rest = null;
try { rest = JSON.parse(localStorage.getItem(KEY)); } catch { /* storage is off */ }
const keep = () => { try { if (rest) localStorage.setItem(KEY, JSON.stringify(rest)); else localStorage.removeItem(KEY); } catch { /* storage is off */ } };
export const restNow = () => (rest && rest.end + 60000 > Date.now() ? { ...rest, left: Math.ceil((rest.end - Date.now()) / 1000) } : null);
export function startRest(seconds) { rest = seconds > 0 ? { end: Date.now() + seconds * 1000, total: seconds, rang: false } : null; keep(); }
export function addRest(seconds) { if (!rest) return; const left = Math.max(0, rest.end - Date.now()) + seconds * 1000; if (left <= 0) return stopRest(); rest = { end: Date.now() + left, total: Math.max(rest.total, left / 1000), rang: false }; keep(); }
export function stopRest() { rest = null; keep(); }
// Called 4 times a second. Returns true when the rest just ended.
export function checkRest() {
  if (!rest || rest.rang || rest.end > Date.now()) return false;
  rest.rang = true; keep();
  if (Date.now() - rest.end < 5000) ring(); // no late noise after a long sleep of the phone
  return true;
}
export const restBar = () => {
  const r = restNow();
  if (!r) return '';
  const over = r.left <= 0;
  return h`<div class="rest ${over ? 'over' : ''}" style="--part:${over ? 1 : r.left / r.total}">
    <button data-do="rest-less" aria-label="${t('restLess')}">−15</button>
    <div role="timer"><span>${over ? t('restOver') : t('rest')}</span><b data-rest>${clock(Math.max(0, r.left))}</b></div>
    <button data-do="rest-more" aria-label="${t('restMore')}">+15</button>
    <button data-do="rest-skip" class="rest-skip" aria-label="${t('restSkip')}" title="${t('restSkip')}">${icon('skip')}</button></div>`;
};

// ---------- hold stopwatch: 5 seconds to get ready, then it counts up ----------
// Returns the seconds, or null when it was closed. side = both sides, the shorter one counts
export function holdTimer({ title, goal = 0, side = false }) {
  return new Promise(done => {
    let phase = 'ready', from = Date.now() + 5000, last = 6, result = null, first = null, rang = false, stopped = 0;
    wakeSound(); keepScreen(true);
    const seconds = () => Math.max(0, Math.floor((Date.now() - from) / 1000));
    const view = () => phase === 'ready' ? h`<div class="hold" tabindex="-1"><p>${side ? t(first === null ? 'holdSide1' : 'holdSide2') : t('holdReady')}</p><b data-count>${Math.max(1, Math.ceil((from - Date.now()) / 1000))}</b><p>${t('holdPosition')}</p></div>`
      : phase === 'run' ? h`<button class="hold run" data-do="stop"><span>${goal ? t('holdGoal', goal) : t('holdGo')}</span><b data-count>${seconds()}</b><span class="tap">${t(laptop.matches ? 'holdStopKeys' : 'holdStop')}</span></button>`
        : h`<div class="hold"><p>${t('holdDone')}</p><b>${num(result)}</b><p>${t('seconds', result)}</p></div>
          <div class="stack">${side && first === null ? h`<button class="main" data-do="other">${t('holdOther')}</button>` : h`<button class="main" data-do="save">${t('save')}</button>`}<button class="soft" data-do="again">${t('holdAgain')}</button></div>`;
    const end = () => { result = seconds(); phase = 'end'; stopped = Date.now(); go(); };
    // With a keyboard: Space or Enter always presses the button of this moment, and Esc stops the clock but keeps the seconds
    const hand = me => { if (laptop.matches) ($('.hold.run, .stack .main', me.box) ?? $('.hold', me.box))?.focus(); };
    const me = sheet({
      title, view, wide: true,
      outside(me) { if (phase === 'run') { end(); me.draw(); hand(me); } },
      act(name) {
        if (name !== 'stop' && Date.now() - stopped < 600) return; // a double tap: the second tap is not for the new buttons
        if (name === 'stop') end();
        if (name === 'again') { phase = 'ready'; from = Date.now() + 5000; last = 6; rang = false; }
        if (name === 'other') { first = result; phase = 'ready'; from = Date.now() + 5000; last = 6; rang = false; }
        if (name === 'save') { clearInterval(loop); answer = first === null ? result : Math.min(first, result); return me.close(); }
        me.draw(); hand(me);
      },
      closed() { clearInterval(loop); done(answer); },
    });
    me.box.addEventListener('cancel', event => { if (phase === 'run') { event.preventDefault(); end(); me.draw(); hand(me); } });
    me.box.addEventListener('keydown', event => { // Esc stops the clock and never throws the seconds away. × closes the window
      if (event.key !== 'Escape' || phase === 'ready') return;
      event.preventDefault(); if (phase === 'run') { end(); me.draw(); hand(me); }
    });
    hand(me);
    let answer = null;
    const loop = setInterval(() => {
      if (phase === 'ready') {
        const left = Math.ceil((from - Date.now()) / 1000);
        if (left <= 0) { phase = 'run'; go(); me.draw(); hand(me); } else if (left !== last) { last = left; if (left <= 3) tick(); $('[data-count]', me.box).textContent = left; }
      } else if (phase === 'run') {
        $('[data-count]', me.box).textContent = seconds();
        if (goal && !rang && seconds() >= goal) { rang = true; ring(); }
      }
    }, 100);
  });
}
