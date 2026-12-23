// Pieces shared by project pages.
import path from 'node:path';
import { esc } from './html.mjs';
import { imageSize } from './images.mjs';

export const root = new URL('../../', import.meta.url).pathname;

export const external = (href) => /^https?:/.test(href);

export const link = (c, { href, label }, cls = '') => {
  const url = external(href) || href.startsWith('mailto:') ? href : c.u(href);
  return `<a${cls ? ` class="${cls}"` : ''} href="${esc(url)}">${esc(label)}</a>`;
};

// `tall` limits the height. It is applied to the attributes, so the space is reserved before
// the picture loads.
export function image(c, { src, alt, contain, lazy = true, cls = '', tall = 560 }) {
  const size = imageSize(path.join(root, src));
  const scale = Math.min(1, tall / size.height);
  const [width, height] = [Math.round(size.width * scale), Math.round(size.height * scale)];
  const names = [cls, contain ? 'contain' : ''].filter(Boolean).join(' ');
  return `<img${names ? ` class="${names}"` : ''} src="${c.u(src)}" alt="${esc(alt)}" width="${width}" height="${height}"${lazy ? ' loading="lazy" decoding="async"' : ''}>`;
}

// `lead` is the part of the caption that must not be missed. It is set in bold.
// `open` turns the picture into a link to the file, for pictures that are shown small.
export function figure({ c, src, alt, caption, lead = '', id, contain, lazy, tall, open }) {
  const picture = image(c, { src, alt, contain, lazy, tall });
  c.figures?.push({ id, caption: `${lead} ${caption}`.trim(), alt });
  return `<figure class="plate" id="${id}">
  ${open ? `<a href="${c.u(src)}">${picture}</a>` : picture}
  <figcaption>${lead ? `<b>${esc(lead)}</b> ` : ''}${esc(caption)}</figcaption>
</figure>`;
}

// A bar chart that is a table, so every value can be read. One row can be marked as mine.
export function bars(c, { id, label, head, rows, max, digits, caption, wide }) {
  const [first, last] = [rows[0], rows.at(-1)];
  c.figures?.push({ id, caption, alt: `${label}, from ${first.name} with ${first.value.toFixed(digits)} to ${last.name} with ${last.value.toFixed(digits)}.` });
  return `<figure class="chart" id="${id}">
  <table class="bars${wide ? ' bars--wide' : ''}"><caption class="sr">${esc(label)}</caption><thead class="sr"><tr><th scope="col">${esc(head[0])}</th><th scope="col">${esc(head[1])}</th></tr></thead><tbody>
  ${rows.map((r) => `<tr${r.gap ? ' class="gap"' : ''}><th scope="row">${esc(r.name)}</th><td><i class="${r.mine ? 'mine' : 'base'}" style="width:${(72 * r.value / max).toFixed(1)}%"></i><span>${r.value.toFixed(digits)}</span>${r.note ? ` <small>${esc(r.note)}</small>` : ''}</td></tr>`).join('\n  ')}
  </tbody></table>
  <figcaption>${esc(caption)}</figcaption>
</figure>`;
}

export function code({ text, caption, href }) {
  return `<figure class="code">
  <pre><code>${esc(text)}</code></pre>
  <figcaption>${esc(caption)}${href ? ` <a href="${esc(href)}">See it in the file</a>` : ''}</figcaption>
</figure>`;
}

export const note = (html) => `<p class="aside">${esc(html)}</p>`;

export function table({ caption, head, rows, numeric = [] }) {
  const cls = (i) => (numeric.includes(i) ? ' class="num"' : '');
  return `<div class="table-wrap"><table>
  <caption>${esc(caption)}</caption>
  <thead><tr>${head.map((h, i) => `<th scope="col"${cls(i)}>${esc(h)}</th>`).join('')}</tr></thead>
  <tbody>${rows.map((r) => `<tr>${r.map((v, i) => (i ? `<td${cls(i)}>${esc(v)}</td>` : `<th scope="row">${esc(v)}</th>`)).join('')}</tr>`).join('')}</tbody>
</table></div>`;
}

export function reproduce(command, text) {
  const here = command.includes('site/') ? ' Run it from a copy of <a href="https://github.com/faycalki/portfolio-responsive-complete">this site’s repository</a>.' : '';
  return `<h2 id="reproduce">Run it yourself</h2>
<p>${esc(text)}${here}</p>
<div class="command"><pre><code>${esc(command)}</code></pre><button type="button" class="copy js-only" data-copy="${esc(command)}">Copy</button></div>`;
}
