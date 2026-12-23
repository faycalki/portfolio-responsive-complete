// Figures drawn for this site. Their numbers come from content/verified/.
import { esc } from './html.mjs';

function dots(coprime, accepted, label) {
  const cols = 20;
  const step = 16;
  const pad = 9;
  const rows = Math.ceil(coprime.length / cols);
  const yes = new Set(accepted);
  let fill = '';
  let ring = '';
  coprime.forEach((base, i) => {
    const x = pad + (i % cols) * step;
    const y = pad + Math.floor(i / cols) * step;
    if (yes.has(base)) fill += `M${x - 5.5} ${y}a5.5 5.5 0 1 0 11 0a5.5 5.5 0 1 0-11 0`;
    else ring += `M${x - 3} ${y}a3 3 0 1 0 6 0a3 3 0 1 0-6 0`;
  });
  const w = pad * 2 + (cols - 1) * step;
  const h = pad * 2 + (rows - 1) * step;
  return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}"><path class="yes" d="${fill}"/>${ring ? `<path class="no" d="${ring}"/>` : ''}</svg>`;
}

export function fermatFigure(c, data, { id = 'grid', heading = false } = {}) {
  const total = data.coprime.length;
  const miller = data.miller_pass.length;
  const caption = 'Each dot is one of the 320 bases below 561 that share no factor with it. A large filled dot means the test calls 561 prime.';
  c.figures?.push({ id, caption: `Fermat’s test accepts 561 for ${total} of ${total} bases. Miller’s test accepts it for ${miller}. ${caption}`, alt: '' });
  return `<figure class="grids" id="${id}">
  <div class="grids__pair">
    <div>
      <p class="grids__name"><b>Fermat’s test</b> accepts 561 for ${total} of ${total} bases</p>
      ${dots(data.coprime, data.coprime, `Grid of ${total} dots, all filled.`)}
    </div>
    <div>
      <p class="grids__name"><b>Miller’s test</b> accepts 561 for ${miller} of ${total} bases</p>
      ${dots(data.coprime, data.miller_pass, `Grid of ${total} dots, ${miller} of them filled.`)}
    </div>
  </div>
  <figcaption>${esc(caption)} Made for this site by running my code from 2021.</figcaption>
</figure>`;
}

// Running totals of 3, 4, 1, 6, 2 and their remainders modulo 5.
export function subsetSumFigure(c, { id = 'running-totals' } = {}) {
  const a = [3, 4, 1, 6, 2];
  const n = a.length;
  const totals = a.reduce((t, x) => [...t, t.at(-1) + x], [0]);
  const rem = totals.map((t) => t % n);
  const [i, j] = (() => {
    for (let q = 1; q < totals.length; q += 1) {
      const p = rem.indexOf(rem[q]);
      if (p < q) return [p, q];
    }
    throw new Error('no pair');
  })();
  const x = (k) => 34 + k * 58;
  const caption = `Example with five numbers. The totals ${totals[i]} and ${totals[j]} both leave remainder ${rem[i]}, so the numbers between them, ${a.slice(i, j).join(' and ')}, add up to a multiple of 5.`;
  c.figures?.push({ id, caption, alt: '' });
  const label = (y, t) => `<text class="lab" x="12" y="${y}">${t}</text>`;
  return `<figure class="totals" id="${id}">
  <svg viewBox="0 0 358 208" role="img" aria-label="${esc(caption)}">
    ${label(18, 'The five numbers')}
    ${a.map((v, k) => `<text class="${k >= i && k < j ? 'hit' : ''}" x="${(x(k) + x(k + 1)) / 2}" y="48" text-anchor="middle">${v}</text>`).join('')}
    <path class="brace" d="M${x(i) + 4} 58v8H${x(j) - 4}v-8"/>
    ${label(94, 'Running totals')}
    <path class="axis" d="M${x(0)} 128H${x(n)}"/>
    ${totals.map((v, k) => `${k === i || k === j ? `<circle class="ring" cx="${x(k)}" cy="118" r="16"/>` : ''}<text class="${k === i || k === j ? 'hit' : ''}" x="${x(k)}" y="124" text-anchor="middle">${v}</text>`).join('')}
    ${label(160, 'Remainders after division by 5')}
    ${rem.map((v, k) => `<text class="${k === i || k === j ? 'hit' : ''}" x="${x(k)}" y="190" text-anchor="middle">${v}</text>`).join('')}
    <path class="brace" d="M${x(i)} 197v6H${x(j)}v-6"/>
  </svg>
  <figcaption>${esc(caption)} Made for this page.</figcaption>
</figure>`;
}

// --- Lines in the plane ----------------------------------------------------

const side = ([a, b, d], [x, y]) => a * x + b * y - d;

// Cuts convex polygons along lines [a, b, d], meaning ax + by = d.
function pieces(w, h, lines) {
  let polygons = [[[0, 0], [w, 0], [w, h], [0, h]]];
  for (const line of lines) {
    polygons = polygons.flatMap((poly) => [1, -1].map((sign) => poly.flatMap((p, i) => {
      const q = poly[(i + 1) % poly.length];
      const [s, t] = [side(line, p) * sign, side(line, q) * sign];
      const cross = s * t < 0 ? [[p[0] + (q[0] - p[0]) * (s / (s - t)), p[1] + (q[1] - p[1]) * (s / (s - t))]] : [];
      return [...(s >= 0 ? [p] : []), ...cross];
    })).filter((poly2) => poly2.length > 2));
  }
  return polygons;
}

const through = ([x1, y1], [x2, y2]) => [y2 - y1, x1 - x2, (y2 - y1) * x1 + (x1 - x2) * y1];
const shape = (poly) => `M${poly.map(([x, y]) => `${Number(x.toFixed(1))} ${Number(y.toFixed(1))}`).join('L')}Z`;
const middle = (poly) => [0, 1].map((k) => poly.reduce((t, p) => t + p[k], 0) / poly.length);
const stroke = ([p, q]) => `M${p.join(' ')}L${q.join(' ')}`;

// Four lines before and after the last one is drawn, coloured by the rule in the proof.
export function twoColourFigure(c, { id = 'two-colours' } = {}) {
  const ends = [[[0, 40], [300, 170]], [[60, 0], [130, 220]], [[0, 190], [300, 60]], [[250, 0], [180, 220]]];
  const lines = ends.map(([p, q]) => through(p, q));
  const panel = (n) => {
    const filled = pieces(300, 220, lines.slice(0, n)).filter((poly) => lines.slice(0, n).filter((l) => side(l, middle(poly)) > 0).length % 2);
    return `<path class="tone" d="${filled.map(shape).join('')}"/><path class="line" d="${ends.slice(0, 3).map(stroke).join('')}"/>${n > 3 ? `<path class="new" d="${stroke(ends[3])}"/>` : ''}`;
  };
  const caption = 'Three lines, coloured with two colours. A fourth line comes in, and every region on its right swaps colour.';
  c.figures?.push({ id, caption, alt: '' });
  return `<figure class="plane" id="${id}">
  <div class="plane__pair">
    <svg viewBox="0 0 300 220" role="img" aria-label="Three lines cut a rectangle into regions. Neighbouring regions have different colours.">${panel(3)}</svg>
    <svg viewBox="0 0 300 220" role="img" aria-label="The same picture with a fourth line. The colours on its right are swapped.">${panel(4)}</svg>
  </div>
  <figcaption>${esc(caption)} Redrawn from the picture in my notes.</figcaption>
</figure>`;
}

// Four lines with a circle around every crossing, next to the same lines through one point.
export function boundedFigure(c, { id = 'zoom-out' } = {}) {
  const ends = [[[87, 0], [183, 220]], [[208, 0], [74, 220]], [[0, 157], [256, 0]], [[0, 59], [218, 220]]];
  const lines = ends.map(([p, q]) => through(p, q));
  const all = pieces(300, 220, lines);
  const closed = all.filter((poly) => poly.every(([x, y]) => x > 0.01 && y > 0.01 && x < 299.99 && y < 219.99));
  const open = all.length - closed.length;
  if (closed.length !== 3 || open !== 8) throw new Error(`expected 3 closed and 8 open regions, got ${closed.length} and ${open}`);
  // The same directions, moved to the centre.
  const centred = ends.map(([[x1, y1], [x2, y2]]) => {
    const long = 200 / Math.hypot(x2 - x1, y2 - y1);
    const [dx, dy] = [(x2 - x1) * long, (y2 - y1) * long].map((v) => Number(v.toFixed(1)));
    return `M${150 - dx} ${110 - dy}L${150 + dx} ${110 + dy}`;
  });
  const caption = 'Four lines make 3 closed regions, all inside the dashed circle, and 8 open ones. Shrink the circle to a point and only the 8 open ones are left.';
  c.figures?.push({ id, caption, alt: '' });
  return `<figure class="plane" id="${id}">
  <div class="plane__pair">
    <svg viewBox="0 0 300 220" role="img" aria-label="Four lines. The three closed regions between them are filled and lie inside a dashed circle."><path class="tone" d="${closed.map(shape).join('')}"/><path class="line" d="${ends.map(stroke).join('')}"/><circle class="ring" cx="150" cy="110" r="88"/></svg>
    <svg viewBox="0 0 300 220" role="img" aria-label="Four lines through one point, with eight open regions between them."><path class="line" d="${centred.join('')}"/><circle class="point" cx="150" cy="110" r="7"/></svg>
  </div>
  <figcaption>${esc(caption)} Redrawn from the picture in my notes.</figcaption>
</figure>`;
}

// The digits of 100/9899 in pairs, above the Fibonacci numbers.
export function fibonacciFigure(c, { id = 'digits' } = {}) {
  const n = 13;
  const digits = String((100n * 10n ** BigInt(2 * n)) / 9899n).padStart(2 * n, '0').match(/../g);
  const fib = [1, 1];
  while (fib.length < n) fib.push(fib.at(-1) + fib.at(-2));
  const caption = 'The digits after the decimal point in pairs, next to the Fibonacci numbers. The first mismatch is where 89 should be.';
  c.figures?.push({ id, caption, alt: '' });
  const row = (name, cells) => `<tr><th scope="row">${name}</th>${cells.map((v, i) => `<td class="num${Number(digits[i]) !== fib[i] ? ' off' : ''}">${v}</td>`).join('')}</tr>`;
  return `<figure class="digits" id="${id}">
  <div class="table-wrap"><table><tbody>
  ${row('Digits', digits)}
  ${row('Fibonacci', fib)}
  </tbody></table></div>
  <figcaption>${esc(caption)}</figcaption>
</figure>`;
}
