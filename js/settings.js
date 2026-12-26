// Settings: language, look, sound, backup, account, training rules
import { h, icon, glass, pills, stepper, readNumber, sheet, ask, toast, giveFile, laptop } from './ui.js';
import { t, language } from './text.js';
import { settings, setSettings, rules, profile, plan } from './store.js';
import { records, putAll, photos, putPhoto, removePhoto, writeMeta, readMeta, deleteAll, hooks } from './db.js';
import { loadUndo } from './store.js';
import { makeBackup, checkBackup, replaceAll } from './backup.js';
import { RULES } from './rules.js';
import { today, showDay, dayOf } from './time.js';
import { ready, account, sync, logIn, logOut, deleteOnline } from './sync.js';
import { wakeSound, ring } from './timer.js';
import { restart } from './start.js';
import { draw, open } from './app.js';

const toData = blob => new Promise((done, fail) => { const r = new FileReader(); r.onload = () => done(r.result); r.onerror = () => fail(r.error); r.readAsDataURL(blob); });
export const toBlob = data => { const [head, body] = data.split(','); return new Blob([Uint8Array.from(atob(body), c => c.charCodeAt(0))], { type: /data:([^;]+)/.exec(head)[1] }); };
const allPhotos = async () => Promise.all((await photos()).map(async p => ({ id: p.id, date: p.date, data: await toData(p.blob) })));

export async function saveBackup() {
  try {
    const file = new File([makeBackup([...records.values()], await allPhotos())], `soft-power-${today()}.json`, { type: 'application/json' });
    if (!await giveFile(file)) return false;
    setSettings({ backupAt: Date.now() });
    toast(t('backupReady'));
    return true;
  } catch (error) { console.error(error); toast(t('errOther')); return false; }
}
async function restore(data) { // the same way for a file and for "undo"
  const old = (await photos()).map(p => p.id);
  await putAll(replaceAll(records, data.records));
  for (const id of old) await removePhoto(id);
  for (const p of data.photos) await putPhoto({ id: p.id, date: p.date, blob: toBlob(p.data) });
  await writeMeta('undo', undefined); await loadUndo();
  hooks.saved();
}
export async function openBackup(file) {
  let data;
  try { data = checkBackup(await file.text()); } catch (error) { console.warn('Not opened:', error.message); toast(t('backupWrong')); return false; }
  const count = data.records.filter(r => r.kind === 'workout').length;
  if (!await ask(t('importBackup'), t(records.size ? 'importReplace' : 'importNew', count, data.photos.length), t('importYes'))) return false;
  if (plan()) { await writeMeta('before-import', makeBackup([...records.values()], await allPhotos())); canGoBack = true; }
  await restore(data);
  setSettings({ backupAt: Number.isFinite(data.savedAt) ? data.savedAt : Date.now() });
  toast(data.bad ? t('importPart', data.bad) : t('importDone'));
  open('today');
  return true;
}

// Where the skill workouts come from (js/programs.js)
const SOURCES = [
  ['r/bodyweightfitness: Recommended Routine', 'https://docs.google.com/document/d/1muqZEGWYyXm7ZZ0scKSvuAt-OnF-R9_0lUndaGtljWs/export?format=pdf'],
  ['Handstand drills', 'https://rcsmit.github.io/hs_drills/handstand_drills.pdf'],
  ['Experience Life: handstand', 'https://experiencelife.lifetime.life/?p=108535'],
  ['Yoga International: how to fall safely', 'https://yogainternational.com/article/view/how-to-safely-fall-out-of-a-handstand/'],
  ['Antranik: L-sit', 'https://antranik.org/?p=6184'],
  ['BarBend: L-sit', 'https://barbend.com/l-sit-hold-progression-for-beginners/'],
  ['Garage Gym Reviews: pull-up', 'https://www.garagegymreviews.com/pull-up-progression'],
  ['BarBend: push-up', 'https://barbend.com/beginner-push-up-program/'],
  ['Garage Gym Reviews: push-up', 'https://garagegymreviews.com/beginner-push-up-program'],
  ['BarBend: diamond push-up', 'https://barbend.com/diamond-push-up'],
];
const RULE_GROUPS = [
  ['ruleWeights', [['ups', 1, 1, 6], ['downs', 1, 1, 6], ['cut', 5, 5, 50], ['spare', 1, 0, 5]]],
  ['ruleBreak', [['breakDays', 1, 7, 60], ['lightCut', 5, 5, 50]]],
  ['ruleReps', [['repsLo', 1, 1, 30], ['repsHi', 1, 1, 50], ['pushLo', 1, 1, 30], ['pushHi', 1, 1, 100], ['repTimes', 1, 1, 6]]],
  ['ruleHold', [['holdLo', 5, 1, 120], ['holdHi', 5, 5, 300], ['holdTimes', 1, 1, 6]]],
  ['ruleHand', [['handLo', 1, 1, 30], ['handHi', 1, 1, 60]]],
  ['ruleSets', [['major', 1, 0, 30], ['minor', 1, 0, 30]]],
];
function rulesSheet() {
  sheet({
    title: t('trainingRules'),
    view: () => { const r = rules(); return h`<p class="muted">${t('rulesText')}</p>${RULE_GROUPS.map(([name, list]) => h`<section class="card stack"><h3>${t(name)}</h3>${list.map(([k, step, min, max]) => h`<p class="muted">${t(`rule-${k}`)}</p>${stepper({ id: k, value: r[k], step, min, max, label: t(`rule-${k}-short`) })}`)}</section>`)}<button class="soft" data-do="reset">${t('rulesReset')}</button>`; },
    input(k, value, me) {
      const n = readNumber(value), [, , min, max] = RULE_GROUPS.flatMap(g => g[1]).find(x => x[0] === k);
      const next = { ...settings().rules, [k]: n === null ? RULES[k] : Math.min(max, Math.max(min, Math.round(n))) };
      for (const [lo, hi] of [['repsLo', 'repsHi'], ['pushLo', 'pushHi'], ['holdLo', 'holdHi'], ['handLo', 'handHi']]) { // "from" is never bigger than "to"
        const a = next[lo] ?? RULES[lo], b = next[hi] ?? RULES[hi];
        if (a > b) next[k === lo ? hi : lo] = k === lo ? a : b;
      }
      const before = JSON.stringify({ ...rules(), [k]: 0 });
      setSettings({ rules: next });
      if (next[k] !== n || JSON.stringify({ ...rules(), [k]: 0 }) !== before) me.draw(); // another box changed too
    },
    act(name, _, me) { if (name === 'reset') { setSettings({ rules: {} }); me.draw(); } }, closed: draw,
  });
}
export function accountSheet(isNew) {
  let email = '', password = '', problem = '', wait = false;
  const choose = kind => (kind === 'other' ? ask(t('otherAccount'), t('otherAccountText'), t('goOn')) : new Promise(done => {
    let answer = null;
    sheet({ title: t('twoPlans'), view: () => h`<p class="say">${t('twoPlansText')}</p><button class="main" data-do="account">${t('useAccount')}</button><button class="soft" data-do="device">${t('useDevice')}</button>`, act(name, _, me) { answer = name; me.close(); }, closed: () => done(answer) });
  }));
  sheet({
    form: true, title: () => t(isNew ? 'signUp' : 'logIn'),
    view: () => h`<p class="muted">${t('accountText')}</p><form class="stack"><label class="field">${t('email')}<input type="email" name="email" autocomplete="email" data-field="email" data-live value="${email}"></label><label class="field">${t('password')}<input type="password" name="password" autocomplete="${isNew ? 'new-password' : 'current-password'}" data-field="password" data-live value="${password}"></label></form>
      ${problem ? h`<p role="alert"><b>${problem}</b></p>` : ''}<button class="main" data-do="go" ${wait ? 'disabled' : ''}>${wait ? t('wait') : t(isNew ? 'signUp' : 'logIn')}</button><button class="link" data-do="other">${t(isNew ? 'haveAccount' : 'noAccount')}</button>${isNew ? h`<p class="muted">${t('noReset')}</p>` : ''}`,
    input(k, v) { if (k === 'email') email = v.trim(); else password = v; },
    async act(name, _, me) {
      if (name === 'other') { isNew = !isNew; problem = ''; return me.draw(); }
      if (!/^\S+@\S+\.\S+$/.test(email) || password.length < 8) { problem = t(password.length < 8 && email ? 'errShort' : 'errEmail'); return me.draw(); }
      wait = true; problem = ''; me.draw();
      const answer = await logIn(email, password, isNew, choose);
      wait = false;
      if (answer.ok) { me.close(); toast(answer.error ? t(answer.error) : t('synced')); if (location.hash.startsWith('#start')) open('today'); else draw(); return; }
      problem = answer.confirm ? t('confirmEmail') : answer.error ? t(answer.error) : ''; me.draw();
    },
  });
}

let canGoBack = false;
export const loadBefore = async () => { canGoBack = Boolean(await readMeta('before-import')); };
const check = (id, label, on) => h`<label class="switch"><span>${label}</span><input type="checkbox" data-field="${id}" ${on ? 'checked' : ''}></label>`;
export default {
  view() {
    const s = settings(), me = account(), installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
    return h`<header class="top">${glass('back', 'back', t('back'))}<div class="title-pill">${t('settings')}</div><span></span></header>
      <section class="card stack"><h2>${t('look')}</h2>${pills('lang', [['en', 'English'], ['ru', 'Русский']], language())}${pills('theme', [['auto', t(laptop.matches ? 'themeAutoLaptop' : 'themeAuto')], ['light', t('themeLight')], ['dark', t('themeDark')]], s.theme)}</section>
      ${ready ? h`<section class="card stack"><h2>${t('account')}</h2>${me ? h`<p class="break"><b>${me.email}</b></p><p class="muted">${me.problem ? t(me.problem) : me.syncedAt ? t('syncedAt', new Intl.DateTimeFormat(language() === 'ru' ? 'ru-RU' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh' }).format(me.syncedAt)) : t('wait')}</p><button class="soft" data-do="sync">${t('syncNow')}</button><button class="soft" data-do="logout">${t('logOut')}</button><button class="link" data-do="delete-online">${t('deleteOnline')}</button>`
        : h`<p class="muted">${t('accountText')}</p><button class="soft" data-do="signup">${t('signUp')}</button><button class="soft" data-do="login">${t('logIn')}</button>`}</section>` : ''}
      <section class="card stack"><h2>${t('backup')}</h2><p class="muted">${s.backupAt ? t('lastBackup', showDay(dayOf(s.backupAt), language(), { day: 'numeric', month: 'long' })) : t('noBackup')} ${t('backupText')}</p>
        <button class="main" data-do="export">${t('exportBackup')}</button><button class="soft" data-do="import">${t('importBackup')}</button><input type="file" accept="application/json,.json" data-field="file" hidden>${canGoBack ? h`<button class="link" data-do="undo-import">${t('undoImport')}</button>` : ''}</section>
      <section class="card stack"><h2>${t('timerTitle')}</h2>${check('sound', t('sound'), s.sound)}${check('vibrate', t('vibration'), s.vibrate)}<button class="soft" data-do="try">${t('trySound')}</button><p class="muted">${t('soundText')}</p></section>
      <section class="card stack" data-side="right"><h2>${t('training')}</h2><button class="soft" data-do="rules">${t('trainingRules')}</button><button class="soft" data-do="questions">${t('questionsAgain')}</button><p class="muted">${t('questionsText')}</p></section>
      ${installed ? '' : h`<section class="card" data-side="right"><h2>${t('install')}</h2><ol class="tips">${t('installSteps').map(x => h`<li>${x}</li>`)}</ol></section>`}
      <section class="card stack" data-side="right"><h2>${t('sources')}</h2><p class="muted">${t('sourcesText')}</p><a href="https://acsm.org/resistance-training-guidelines-update-2026/" target="_blank" rel="noopener">ACSM 2026</a>
        <p class="muted">${t('skillSources')}</p><ul class="links">${SOURCES.map(([name, url]) => h`<li><a href="${url}" target="_blank" rel="noopener">${name}</a></li>`)}</ul><p class="muted">${t('notDoctor')}</p></section>
      <button class="soft danger" data-side="right" data-do="delete-all">${icon('trash')}${t('deleteAll')}</button>`;
  },
  field(name, value, event) {
    if (name === 'file') { const f = event.target.files[0]; event.target.value = ''; if (f) openBackup(f); return; }
    setSettings({ [name]: value });
  },
  async act(name, el) {
    const id = el.dataset.id;
    if (name === 'back') open(profile() ? 'today' : 'start');
    if (name === 'lang') { setSettings({ lang: id }); draw(); }
    if (name === 'theme') { setSettings({ theme: id }); draw(); }
    if (name === 'try') { wakeSound(); setTimeout(ring, 120); }
    if (name === 'export') { await saveBackup(); draw(); }
    if (name === 'import') document.querySelector('[data-field=file]').click();
    if (name === 'undo-import' && await ask(t('undoImport'), t('undoImportText'), t('importYes'))) { await restore(checkBackup(await readMeta('before-import'))); await writeMeta('before-import', undefined); canGoBack = false; toast(t('importDone')); draw(); }
    if (name === 'rules') rulesSheet();
    if (name === 'questions') restart();
    if (name === 'signup') accountSheet(true);
    if (name === 'login') accountSheet(false);
    if (name === 'sync') { const good = await sync(); toast(good ? t('synced') : t(account()?.problem ?? 'errOther')); draw(); }
    if (name === 'logout' && await ask(t('logOut'), t('logOutText'), t('logOut'))) { await logOut(); draw(); }
    if (name === 'delete-online' && await ask(t('deleteOnline'), t('deleteOnlineText'), t('delete'))) { const x = await deleteOnline(); toast(x.error ? t(x.error) : t('deleted')); draw(); }
    if (name === 'delete-all' && await ask(t('deleteAll'), t(account() ? 'deleteAllAccount' : 'deleteAllText'), t('delete'))) { await logOut(); await deleteAll(); try { localStorage.removeItem('soft-power-rest'); } catch { /* off */ } location.hash = ''; location.reload(); }
  },
};
