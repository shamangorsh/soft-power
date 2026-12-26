// A small line chart (SVG). Touch or move the mouse to see the numbers. There is always a table too.
import { h } from './ui.js';
import { t, num, language } from './text.js';
import { showDay, daysBetween } from './time.js';

const W = 340, H = 200, L = 34, R = 14, T = 26, B = 26;
const charts = new Map();
let count = 0;
function ticks(min, max) {
  if (min === max) { min -= 1; max += 1; }
  const raw = (max - min) / 3, power = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 2.5, 5, 10].map(x => x * power).find(x => x >= raw);
  const out = [];
  for (let v = Math.floor(min / step) * step; v <= max + step * .999; v += step) out.push(Math.round(v * 1000) / 1000);
  return out;
}
// series: [{ name, color, points: [{ date, value }], line: true, dots: true }]
export function lineChart({ series, unit = '', label, zero = false }) {
  const all = series.flatMap(s => s.points);
  if (!all.length) return h`<p class="empty">${t('noDataYet')}</p>`;
  const dates = [...new Set(all.map(p => p.date))].sort(), values = all.map(p => p.value), first = dates[0], days = Math.max(1, daysBetween(first, dates.at(-1)));
  const y = ticks(zero ? 0 : Math.min(...values), Math.max(...values)), lo = Math.max(y[0], Math.min(...values) >= 0 && y[0] < 0 ? 0 : y[0]), hi = y.at(-1);
  const X = d => (dates.length === 1 ? (L + W - R) / 2 : L + daysBetween(first, d) / days * (W - L - R)), Y = v => T + (hi - v) / (hi - lo || 1) * (H - T - B);
  const id = `c${++count}`;
  if (charts.size > 40) charts.delete(charts.keys().next().value);
  charts.set(id, { series, dates, unit, X });
  const names = dates.length > 2 ? [dates[0], dates[Math.floor((dates.length - 1) / 2)], dates.at(-1)] : dates;
  const shownNames = names.filter((d, i) => i === 0 || X(d) - X(names[i - 1]) > 62 || i === names.length - 1).filter((d, i, a) => i === a.length - 1 || X(a.at(-1)) - X(d) > 62);
  const main = series.at(-1).points.at(-1), prev = series.at(-1).points.at(-2), under = prev && prev.value > main.value; // the number never covers the line
  return h`<div class="chart" data-chart="${id}"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}">
      ${y.filter(v => v >= lo).map(v => h`<line class="grid" x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${L - 6}" y="${Y(v) + 4}" text-anchor="end">${num(v)}</text>`)}
      ${shownNames.map((d, i) => h`<text x="${X(d)}" y="${H - 6}" text-anchor="${dates.length === 1 ? 'middle' : i === 0 && d === first ? 'start' : d === dates.at(-1) ? 'end' : 'middle'}">${showDay(d, language())}</text>`)}
      <line class="cross" y1="${T}" y2="${H - B}" visibility="hidden"/>
      ${series.map(s => h`${s.line !== false && s.points.length > 1 ? h`<polyline points="${s.points.map(p => `${X(p.date).toFixed(1)},${Y(p.value).toFixed(1)}`).join(' ')}" fill="none" stroke="var(${s.color})" stroke-width="${s.wide ?? 2}" stroke-linejoin="round" stroke-linecap="round"/>` : ''}${s.dots !== false || s.points.length === 1 ? s.points.map(p => h`<circle cx="${X(p.date).toFixed(1)}" cy="${Y(p.value).toFixed(1)}" r="${s.points.length > 40 ? 2.5 : 4}" fill="var(${s.color})" stroke="var(--field)" stroke-width="${s.points.length > 40 ? 0 : 2}"/>`) : ''}`)}
      ${series.length > 1 ? '' : h`<text class="end" x="${Math.min(X(main.date), W - 4)}" y="${under ? Math.min(H - B - 3, Y(main.value) + 19) : Math.max(12, Y(main.value) - 12)}" text-anchor="${dates.length === 1 ? 'middle' : 'end'}">${num(main.value, 1)} ${unit}</text>`}</svg></div>
    ${series.length > 1 ? h`<div class="legend">${series.map(s => h`<span><i style="background:var(${s.color})"></i>${s.name}</span>`)}</div>` : ''}
    <details><summary>${t('showTable')}</summary><table><thead><tr><th>${t('date')}</th>${series.map(s => h`<th>${s.name}${unit && `, ${unit}`}</th>`)}</tr></thead><tbody>${[...dates].reverse().map(d => h`<tr><td>${showDay(d, language(), { day: 'numeric', month: 'short', year: '2-digit' })}</td>${series.map(s => h`<td>${num(s.points.find(p => p.date === d)?.value ?? null, 1)}</td>`)}</tr>`)}</tbody></table></details>`;
}
const hide = box => { box.querySelector('.bubble')?.remove(); box.querySelector('.cross')?.setAttribute('visibility', 'hidden'); };
function point(event) {
  const box = event.target.closest?.('.chart');
  document.querySelectorAll('.chart:has(.bubble)').forEach(c => { if (c !== box) hide(c); });
  const c = box && charts.get(box.dataset.chart);
  if (!c) return;
  const r = box.getBoundingClientRect(), x = (event.clientX - r.left) / r.width * W;
  const date = c.dates.reduce((a, b) => (Math.abs(c.X(b) - x) < Math.abs(c.X(a) - x) ? b : a)), at = c.X(date);
  let bubble = box.querySelector('.bubble');
  if (!bubble) { bubble = document.createElement('div'); bubble.className = 'bubble'; box.append(bubble); }
  bubble.textContent = `${showDay(date, language())} · ${c.series.map(s => s.points.find(p => p.date === date)).map((p, i) => p && `${c.series.length > 1 ? `${c.series[i].name}: ` : ''}${num(p.value, 1)} ${c.unit}`).filter(Boolean).join(' · ')}`;
  const half = bubble.offsetWidth / 2, px = at / W * r.width;
  bubble.style.left = `${Math.min(Math.max(px, half - 6), r.width - half + 6)}px`;
  const cross = box.querySelector('.cross');
  for (const k of ['x1', 'x2']) cross.setAttribute(k, at);
  cross.setAttribute('visibility', 'visible');
}
document.addEventListener('pointermove', point);
document.addEventListener('pointerdown', point);
