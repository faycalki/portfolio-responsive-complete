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
