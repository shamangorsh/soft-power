// "You are ready for the next level": a suggestion with two buttons. Nothing changes without a yes.
import { h, toast, nameOf } from './ui.js';
import { t, exName } from './text.js';
import { PATHS } from './exercises.js';
import { levelOf, setLevel, progressOf, exercise, settings, setSettings, profile } from './store.js';
import { draw } from './app.js';

export const readyPaths = () => (profile() ? Object.keys(PATHS).filter(p => progressOf(p).ready && settings().levelLater?.[p] !== levelOf(p)) : []);
export const levelUps = (only = null) => {
  const all = readyPaths().filter(p => !only || p === only);
  return all.length ? h`<section class="card level-up"><h2>${t('levelReady')}</h2>${all.map(p => { const now = levelOf(p), name = t(`skill-${p}`); return h`<div><p><b>${name}</b><span class="muted">${exName(PATHS[p].levels[now])} → ${exName(PATHS[p].levels[now + 1])}</span></p>
    <div class="row"><button class="pill on" data-level-up="${p}" aria-label="${name}: ${t('levelYes')}">${t('levelYes')}</button><button class="link" data-level-later="${p}" aria-label="${name}: ${t('notNow')}">${t('notNow')}</button></div></div>`; })}</section>` : '';
};
document.addEventListener('click', event => {
  const up = event.target.closest?.('[data-level-up]')?.dataset.levelUp, later = event.target.closest?.('[data-level-later]')?.dataset.levelLater;
  if (up) { setLevel(up, levelOf(up) + 1); toast(t('levelNow', nameOf(exercise(PATHS[up].levels[levelOf(up)])))); draw(); }
  if (later) { setSettings({ levelLater: { ...settings().levelLater, [later]: levelOf(later) } }); draw(); }
});
