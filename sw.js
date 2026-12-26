// Offline mode. The whole app is saved on the phone and opens from there, so slow gym internet is not a problem.
// The next two lines are written by: node tools/release.mjs
const VERSION = 'a6830d28a5';
const FILES = ["./","css/buttons.css","css/dots.css","css/laptop.css","css/look.css","css/petals.css","css/poster.css","css/shadow.css","css/style.css","css/week.css","img/covers/body-back.webp","img/covers/body-front.webp","img/covers/body.webp","img/covers/library.webp","img/covers/plan.webp","img/covers/progress.webp","img/covers/settings.webp","img/covers/skills.webp","img/ex/back-extension.webp","img/ex/band-curl.webp","img/ex/band-good-morning.webp","img/ex/band-press.webp","img/ex/band-pull-up.webp","img/ex/band-pulldown.webp","img/ex/band-row.webp","img/ex/band-shoulder-press.webp","img/ex/barbell-row.webp","img/ex/bench-press.webp","img/ex/bird-dog.webp","img/ex/body-squat.webp","img/ex/box-pike-hold.webp","img/ex/bulgarian-squat.webp","img/ex/cable-fly.webp","img/ex/calf-raise.webp","img/ex/chest-press.webp","img/ex/chest-wall-handstand.webp","img/ex/chin-hold.webp","img/ex/chin-up.webp","img/ex/db-bench.webp","img/ex/db-curl.webp","img/ex/db-row.webp","img/ex/db-shoulder-press.webp","img/ex/dead-bug.webp","img/ex/dead-hang.webp","img/ex/deadlift.webp","img/ex/diamond-push-up.webp","img/ex/dip.webp","img/ex/exit-practice.webp","img/ex/face-pull.webp","img/ex/floor-press.webp","img/ex/free-handstand.webp","img/ex/front-squat.webp","img/ex/glute-bridge.webp","img/ex/goblet-squat.webp","img/ex/handstand-exit.webp","img/ex/hanging-knee-raise.webp","img/ex/hanging-leg-raise.webp","img/ex/hip-flexor-stretch.webp","img/ex/hip-thrust.webp","img/ex/hollow-hold.webp","img/ex/incline-db-bench.webp","img/ex/incline-push-up.webp","img/ex/inverted-row.webp","img/ex/kick-up.webp","img/ex/knee-push-up.webp","img/ex/lat-pulldown.webp","img/ex/lat-stretch.webp","img/ex/lateral-raise.webp","img/ex/leg-curl.webp","img/ex/leg-extension.webp","img/ex/leg-press.webp","img/ex/lsit-adv-tuck.webp","img/ex/lsit-foot.webp","img/ex/lsit-full.webp","img/ex/lsit-one-foot.webp","img/ex/lsit-one-leg.webp","img/ex/lsit-pull-up.webp","img/ex/lsit-tuck.webp","img/ex/lunge.webp","img/ex/machine-shoulder-press.webp","img/ex/negative-pull-up.webp","img/ex/overhead-press.webp","img/ex/own-exercise.webp","img/ex/pallof-press.webp","img/ex/pike-hold.webp","img/ex/pike-lifts.webp","img/ex/pike-push-up.webp","img/ex/pike-stretch.webp","img/ex/plank-shrugs.webp","img/ex/plank-taps.webp","img/ex/plank.webp","img/ex/prone-pull.webp","img/ex/pull-up.webp","img/ex/push-up.webp","img/ex/rdl.webp","img/ex/reverse-fly.webp","img/ex/scapular-pull.webp","img/ex/seated-row.webp","img/ex/short-handstand.webp","img/ex/shoulder-opener.webp","img/ex/side-plank.webp","img/ex/single-leg-rdl.webp","img/ex/slider-curl.webp","img/ex/split-squat.webp","img/ex/squat.webp","img/ex/step-up.webp","img/ex/support-hold.webp","img/ex/toe-pulls.webp","img/ex/triceps-extension.webp","img/ex/triceps-pushdown.webp","img/ex/wall-push-up.webp","img/ex/wall-walk.webp","img/ex/warm-up.webp","img/ex/wrist-prep.webp","img/ex/wrist-rocks.webp","img/icon-180.png","img/icon-192.png","img/icon-512.png","img/icon-round-512.png","img/petals/body-kettlebell.jpg","img/petals/full-handstand.jpg","img/petals/full-lsit.jpg","img/petals/full-pull.jpg","img/petals/full-push.jpg","img/petals/list-pink.jpg","img/petals/list-red-2.jpg","img/petals/list-yellow.jpg","img/petals/poster-back-set-far.jpg","img/petals/poster-ball-long-far.jpg","img/petals/poster-day-handstand.jpg","img/petals/poster-day-lsit.jpg","img/petals/poster-day-pull.jpg","img/petals/poster-day-push.jpg","img/petals/poster-floor-set.jpg","img/petals/poster-hug-set-far.jpg","img/petals/poster-hug-set-tall.jpg","img/petals/poster-rest-bottle-far.jpg","img/petals/poster-rest-mat-far.jpg","img/petals/poster-rest-music-far.jpg","img/petals/poster-stretch-long-far.jpg","img/petals/shadow-man.jpg","img/petals/skill-handstand.jpg","img/petals/skill-lsit.jpg","img/petals/skill-pull.jpg","img/petals/skill-push.jpg","img/petals/thing-dumbbell.webp","img/petals/thing-kettlebell.webp","img/petals/thing-rings.webp","js/app.js","js/backup.js","js/body.js","js/chart.js","js/config.js","js/db.js","js/dots.js","js/exercises.js","js/levels.js","js/library.js","js/petals.js","js/plan.js","js/planner.js","js/programs.js","js/progress.js","js/rules.js","js/settings.js","js/skills.js","js/start.js","js/store.js","js/sync.js","js/text-en.js","js/text-ru.js","js/text.js","js/time.js","js/timer.js","js/today.js","js/ui.js","js/workout.js","manifest.webmanifest"];

const CACHE = `soft-power-${VERSION}`;
// The letters (Google Fonts): the list of files, and the Latin and Russian files in it. They stay when a new version comes
const FONTS = 'soft-letters', isFont = url => /(^|\.)fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
async function saveFonts() {
  const page = await (await (await caches.open(CACHE)).match('./')).text(), href = /href="(https:\/\/fonts\.googleapis\.com\/css2[^"]+)"/.exec(page)?.[1].replaceAll('&amp;', '&');
  if (!href) return;
  const cache = await caches.open(FONTS);
  if (await cache.match(href)) return;
  const list = await fetch(href), css = await list.clone().text();
  const files = [...css.matchAll(/\/\* (latin|latin-ext|cyrillic) \*\/[^}]*?url\((https:[^)]+)\)/g)].map(x => x[2]);
  await cache.addAll([...new Set(files)]);
  await cache.put(href, list);
}
// The wide photos are only for laptops. A phone never loads them; a laptop saves each one when it shows it
async function keep(cache, request) { const got = await fetch(request); if (got.ok) await cache.put(request, got.clone()); return got; }
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(async cache => {
    for (let i = 0; i < FILES.length; i += 12) await cache.addAll(FILES.slice(i, i + 12).map(f => new Request(f, { cache: 'reload' })));
    await saveFonts().catch(() => {}); // no letters is not a reason to have no app: then the phone's own letters are used
  }));
});
self.addEventListener('activate', event => {
  // Only our own old copies
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('soft-power-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('message', event => { if (event.data === 'use-new-version') self.skipWaiting(); });
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET') return;
  if (isFont(url)) return event.respondWith(caches.open(FONTS).then(async cache => await cache.match(event.request.url) ?? fetch(event.request)));
  if (url.origin !== location.origin) return;
  event.respondWith(caches.open(CACHE).then(async cache =>
    await cache.match(event.request.mode === 'navigate' ? './' : event.request, { ignoreSearch: true }) ?? (url.pathname.includes('/img/wide/') ? keep(cache, event.request) : fetch(event.request))));
});
