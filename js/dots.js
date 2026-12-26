// Dotted letters, like a light board: round dots on a square grid. Inside a letter the dots grow together, at its edge they get small.
// The real text stays in the page (transparent), so screen readers and "find in page" still work.
const cell = 4; // the letters are measured in small steps: 4 steps for one dot
function linesOf(node) {
  const lines = [], range = document.createRange();
  for (let i = 0; i < node.length; i++) {
    range.setStart(node, i); range.setEnd(node, i + 1);
    const box = range.getBoundingClientRect(); if (!box.width) continue;
    const last = lines.at(-1);
    if (last && Math.abs(last.top - box.top) < box.height / 2) last.text += node.data[i];
    else lines.push({ text: node.data[i], left: box.left, top: box.top });
  }
  return lines;
}
// oneLine: a long name ("Handstand") gets smaller letters, so it stays on one line. Not under 46 px: then it may have two lines
function fit(title, node) {
  title.style.fontSize = ''; title.style.whiteSpace = 'nowrap';
  const range = document.createRange(); range.selectNodeContents(node);
  const wide = range.getBoundingClientRect().width, room = title.parentElement.clientWidth - 40, size = parseFloat(getComputedStyle(title).fontSize);
  title.style.whiteSpace = '';
  if (wide > room) title.style.fontSize = `${Math.max(46, size * room / wide)}px`;
}
const sumColumn = (sum, W, H, x) => sum[H * (W + 1) + x + 1] - sum[H * (W + 1) + x];
export async function dotted(title, oneLine = false) {
  const node = title?.firstChild; if (node?.nodeType !== 3) return;
  if (oneLine) { const css = getComputedStyle(title); try { await document.fonts.load(`${css.fontWeight} ${css.fontSize} ${css.fontFamily}`, node.data); } catch { /* see below */ } if (!title.isConnected) return; fit(title, node); }
  const css = getComputedStyle(title), size = parseFloat(css.fontSize), font = `${css.fontStyle} ${css.fontWeight} ${size}px ${css.fontFamily}`;
  const set = name => parseFloat(css.getPropertyValue(name)) || 0;
  try { await document.fonts.load(font, node.data); } catch { /* without the font file the next font in the list is used */ }
  if (!title.isConnected) return;
  title.querySelector('canvas')?.remove();
  const step = Math.max(2.2, size / (set('--dot-rows') || 28)), pad = Math.ceil(size * .5), box = title.getBoundingClientRect();
  const w = Math.ceil(box.width + pad * 2), h = Math.ceil(box.height + pad * 2), k = cell / step; // k: small steps in one css pixel
  const plan = document.createElement('canvas'); plan.width = Math.ceil(w * k); plan.height = Math.ceil(h * k);
  const p = plan.getContext('2d', { willReadFrequently: true }), W = plan.width, H = plan.height; if (!W || !H) return; // the page changed at this moment: nothing to draw
  p.scale(k, k); p.font = font; p.letterSpacing = css.letterSpacing === 'normal' ? '0px' : css.letterSpacing; p.textBaseline = 'alphabetic';
  p.lineWidth = size * set('--dot-bold'); p.lineJoin = 'round'; // a thin script font can get thicker lines
  for (const line of linesOf(node)) {
    const x = line.left - box.left + pad, y = line.top - box.top + pad + p.measureText('x').fontBoundingBoxAscent;
    p.fillText(line.text, x, y); if (p.lineWidth > .01) p.strokeText(line.text, x, y);
  }
  // how full every place is: one table of sums, then any square is four numbers
  const ink = p.getImageData(0, 0, W, H).data, sum = new Float64Array((W + 1) * (H + 1));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) sum[(y + 1) * (W + 1) + x + 1] = ink[(y * W + x) * 4 + 3] + sum[y * (W + 1) + x + 1] + sum[(y + 1) * (W + 1) + x] - sum[y * (W + 1) + x];
  // a script font leans to the right: put the middle of the letters (not of the text box) on the middle of the page
  let move = 0;
  if (oneLine && css.textAlign === 'center') {
    let from = 0, to = W; const empty = x => sumColumn(sum, W, H, x) < 255 * 2;
    while (from < W && empty(from)) from++; while (to > from && empty(to - 1)) to--;
    if (to > from) move = Math.max(-26, Math.min(26, w / 2 - (from + to) / 2 / k));
  }
  const sharp = Math.min(3, devicePixelRatio || 1), c = document.createElement('canvas');
  c.width = w * sharp; c.height = h * sharp; c.setAttribute('aria-hidden', 'true');
  c.style.cssText = `position:absolute;left:${move - pad}px;top:${-pad}px;width:${w}px;height:${h}px;pointer-events:none`;
  const g = c.getContext('2d'); g.scale(sharp, sharp); g.fillStyle = css.getPropertyValue('--dot').trim() || css.color; g.beginPath();
  const half = Math.round(cell * (set('--dot-soft') || .8)), all = 255 * 4 * half * half, big = set('--dot-size') || .62;
  for (let y = cell / 2; y < H; y += cell) for (let x = cell / 2; x < W; x += cell) {
    const x0 = Math.max(0, x - half), x1 = Math.min(W, x + half), y0 = Math.max(0, y - half), y1 = Math.min(H, y + half);
    const full = (sum[y1 * (W + 1) + x1] - sum[y0 * (W + 1) + x1] - sum[y1 * (W + 1) + x0] + sum[y0 * (W + 1) + x0]) / all; if (full < .06) continue;
    const r = step * big * Math.pow(full, .6), cx = x / k, cy = y / k;
    g.moveTo(cx + r, cy); g.arc(cx, cy, r, 0, Math.PI * 2);
  }
  g.fill(); title.append(c); title.classList.add('dotted');
}
