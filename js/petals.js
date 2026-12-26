// How the Today page looks: one photo with dotted white words, the week, the list on the wall, four skills, the weight. The numbers come from today.js
import { h, glass, laptop } from './ui.js';
import { t } from './text.js';
import { people } from './store.js';

const pic = (name, w, ht, more = '') => h`<img src="img/petals/${name}.jpg" alt="" width="${w}" height="${ht}" ${more}>`;
const lazy = h`loading="lazy"`;

// Each day has its own photo from one photo shoot: Day A, B, C, D, E. A sixth day starts again with the first photo (css/poster.css).
// The shoot has only a woman, so with "man" in Settings the page keeps the sunset photo (css/shadow.css).
const SHOOT = ['ball-long', 'stretch-long', 'floor-set', 'back-set', 'hug-set'];
// A workout for one skill has a photo of this skill. Its page has the layout of the fifth day (class "hug set")
const lookOf = m => people() !== 'woman' ? 'shadow' : m.skill ? `day-${m.skill}` : SHOOT[m.photo % SHOOT.length];
// The other days' photos load early, so a tap on another day changes the photo at once
const early = new Map();
// these photos are taken from farther away, so the button does not cover her (the floor stretch has enough room as it is)
const file = x => `poster-${x}${x === 'floor-set' || !(SHOOT.includes(x) || x.startsWith('rest-')) ? '' : '-far'}`;
// On a laptop the same photo is wide: the pink room goes on to the left and right. The mat ends at the edge of its photo, so there she has the bottle
export const photoOf = name => laptop.matches ? `img/wide/${name.replace(/^poster-/, '').replace('rest-mat', 'rest-bottle')}.webp` : `img/petals/${name}.jpg`;
const loadEarly = m => { if (people() === 'woman') for (const x of [...SHOOT.slice(0, m.days.length), `rest-${restOf()}`]) if (!early.has(photoOf(file(x)))) { const i = new Image(); i.src = photoOf(file(x)); early.set(photoOf(file(x)), i); } };
// The picture behind "In this workout": Day A red, B pink, C yellow, then again from red
const LIST = ['red', 'pink', 'yellow'];
const days = m => m.days.length ? h`<div class="days" role="group" aria-label="${t('otherDay')}">${m.days.map((d, k) => h`<button data-do="choose" data-id="${k}" aria-pressed="${String(d.on)}">${d.name}</button>`)}</div>` : '';
const top = () => h`<div class="hero-top">${glass('library', 'book', t('library'))}${glass('settings', 'cog', t('settings'))}</div>`; // the same round buttons as on all other pages
// "17 sets" stays on one line
const together = text => text.includes(' · ') ? text.split(' · ').map(x => x.replaceAll(' ', '\u00a0')).join(' · ') : text;
const words = m => h`<h1 class="break">${m.title}</h1><p class="date">${m.date}</p><p class="facts">${together(m.text)}</p>`;
// "This week": each workout has a small yellow thing in its round sign (first workout of the plan = dumbbell, second = rings, third = kettlebell, then again)
const THINGS = ['dumbbell', 'rings', 'kettlebell'];
const go = m => h`<button class="go" data-do="${m.button[0]}">${m.button[1]}</button>`;

// When there is nothing to start (after the workout, on a rest day) she rests: one of three sitting photos.
// The photo is picked at random, but from the date, so it stays the same all day and does not jump when the page is drawn again.
// The page keeps the layout of the fifth day (class "hug set"), only the photo is another one.
const RESTS = ['mat', 'bottle', 'music'];
// Every three days show all three photos once, in a mixed order, and never the same photo two days in a row.
const ORDERS = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
const mix = n => { n ^= n >>> 16; n = Math.imul(n, 0x7feb352d); n ^= n >>> 15; n = Math.imul(n, 0x846ca68b); return (n ^ n >>> 16) >>> 0; };
export const restOf = (now = new Date()) => {
  const day = Math.floor((now - now.getTimezoneOffset() * 60000) / 86400000), block = Math.floor(day / 3);
  const order = [...ORDERS[mix(block) % 6]], before = ORDERS[mix(block - 1) % 6][2]; // the last photo of the three days before
  if (order[0] === before) [order[0], order[1]] = [order[1], order[0]];
  return RESTS[order[day % 3]];
};
const resting = (m, look) => look !== 'shadow' && !['start', 'continue'].includes(m.button[0]);
const poster = m => { const look = lookOf(m), rest = resting(m, look); loadEarly(m); return h`<section class="hero poster ${rest ? `hug set rest rest-${restOf()}` : m.skill && look !== 'shadow' ? `hug set for-${m.skill}` : look.replace('-', ' ')}"><img src="${photoOf(look === 'shadow' ? `shadow-${people()}` : file(rest ? `rest-${restOf()}` : look))}" alt="">${top()}<div class="title">${words(m)}</div>${go(m)}${days(m)}</section>`; };

const skills = m => (m.skills.length ? h`<section class="prints"><div class="prints-top"><h2>${t('tab-skills')}</h2><button class="line" data-do="skills" aria-label="${t('tab-skills')}. ${t('viewAll')}">${t('viewAll')}</button></div>
    ${m.skills.map(x => h`<button data-do="skill" data-id="${x.path}">${pic(`skill-${x.path}`, 900, 1200, lazy)}<b>${x.name}</b><span class="break">${x.now}</span><span class="level">${x.level}</span></button>`)}</section>` : '');
const weight = m => (m.body ? h`<button class="stones" data-do="body">${pic('body-kettlebell', 1080, 1440, lazy)}<span class="stones-name">${t('tab-body')}</span>${m.weight ? h`<span class="kilos"><b>${m.weight}</b> ${t('kg')}</span><span>${m.weighed}</span>` : h`<span>${t('viewAll')}</span>`}</button>` : '');

export default m => h`<div class="screen">
    ${poster(m)}
    ${m.week.length ? h`<button class="strip" data-do="progress"><span class="strip-top"><b>${t('thisWeek')}</b><span>${t('weekLine', m.done, m.week.length)}</span></span>
      <ol style="--n:${m.week.length}">${m.week.map(x => h`<li class="${x.state}"><i data-thing="${THINGS[x.thing % 3]}"></i><b class="break">${x.name}</b><span>${x.when}</span></li>`)}</ol></button>` : ''}</div>
  ${m.cards}
  ${m.list.length ? h`<section class="words list-${LIST[m.photo % 3]}"><h2>${t('todayList')}</h2>
    <ol>${m.list.map(x => h`<li><b>${x.name}</b><span>${x.goal}</span></li>`)}</ol>
    <button class="line" data-do="plan" aria-label="${t('todayList')}. ${t('viewAll')}">${t('viewAll')}</button></section>` : ''}
  ${laptop.matches && m.list.length ? [weight(m), skills(m)] : [skills(m), weight(m)]}
  ${m.backup}`;
