// Draws the picture that appears when a page is shared. Run after npm run build:
//   npm run previews            all pages
//   npm run previews -- subset-sum room-scanner
// Each picture shows the page's question and a real figure, formula or screenshot from it.
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { site } from './content/site.mjs';
import { serve } from './serve.mjs';

const root = new URL('../', import.meta.url).pathname;
const { chromium } = createRequire(import.meta.url)('playwright');
const only = process.argv.slice(2);

const pages = [['home', ''], ['projects', 'projects/'], ['math', 'math/']];
for (const kind of ['projects', 'math']) {
  for (const d of fs.readdirSync(path.join(root, kind), { withFileTypes: true })) if (d.isDirectory()) pages.push([d.name, `${kind}/${d.name}/`]);
}

const css = `
  html, body { width: 1200px; height: 630px; overflow: hidden; }
  .share { position: absolute; inset: 0; display: grid; grid-template-columns: 1fr 500px; gap: 0 56px; padding: 52px 60px 44px; grid-template-rows: 1fr auto; background: var(--paper); }
  .share--wide { grid-template-columns: 1fr; grid-template-rows: auto minmax(0, 1fr) auto; row-gap: 26px; }
  .share h1 { font-size: 54px; line-height: 1.1; max-width: none; }
  .share--long h1 { font-size: 45px; }
  .share p.take { font-size: 27px; line-height: 1.4; margin-top: 22px; max-width: none; }
  .share .who { grid-column: 1 / -1; font-size: 24px; border-top: 1px solid var(--edge); padding-top: 18px; }
  .share .who b { font: 400 30px var(--title); margin-right: 14px; }
  .share .what { align-self: center; min-width: 0; font-size: 25px; }
  .share .what > img, .share .what > video { width: 100%; height: auto; max-height: 440px; object-fit: contain; object-position: left center; }
  .share .what > svg { width: 100%; height: auto; max-height: 470px; border: 1px solid var(--edge); }
  .share .totals-share > svg { border: 0; }
  .share .grids__pair { gap: 34px; } .share .grids__name { font-size: 21px; }
  .share .own { position: relative; padding-left: 26px; } .share .own::before { content: ""; position: absolute; inset: 0 auto 0 0; width: 11px; border: 4px solid var(--mark); border-right: 0; }
  .share .display { overflow: visible; }
  .share .chain__row { margin: 0; } .share .node { padding: 18px 10px; }
  .share .game .left { display: none; }
  .share pre { font-size: 19px; border: 1px solid var(--rule); background: var(--wash); padding: 20px; overflow: hidden; }`;

function compose(role) {
  const q = (s) => document.querySelector(s);
  const main = q('main');
  const title = (q('.hero') ? 'Faycal Kilali' : q('main h1').textContent);
  const take = q('.hero__say') ?? q('.answer') ?? q('.project__body > p');
  const text = take?.textContent.trim() ?? '';
  // Whole sentences while they fit, otherwise the start of the first one.
  let firstSentences = '';
  for (const sentence of text.split(/(?<=[.?!])(?<!vs\.)\s+/)) {
    if ((firstSentences + sentence).length > 175) break;
    firstSentences += `${firstSentences ? ' ' : ''}${sentence}`;
  }
  firstSentences ||= `${text.slice(0, 165).replace(/[\s,;:]+\S*$/, '')}…`;
  const what = document.createElement('div');
  what.className = 'what';
  let wide = false;
  const pick = ['.shot__view svg', '.play__view svg', '#two-colours svg', '.scanner__view svg', '.chain__row', '.words table', '.grids__pair', '.totals svg', '.step--decisive .own', '.project__body .plate img', '.project__body video', '.project__body .code pre', '.start'].find((s) => q(s));
  if (pick === '.start') {
    q('.start').querySelectorAll('li p, h2').forEach((e) => e.remove());
    wide = true;
  }
  if (pick === '.step--decisive .own') {
    const own = q(pick).cloneNode(true);
    // The paragraph with the most mathematics, short enough to read at this size.
    const parts = [...own.children].filter((p) => p.querySelector('.katex'));
    const score = (p) => p.querySelectorAll('.display').length * 5 + p.querySelectorAll('.katex').length - Math.max(0, p.textContent.length - 900) / 60;
    const best = parts.sort((a, b) => score(b) - score(a))[0] ?? own.firstElementChild;
    own.replaceChildren(best);
    what.append(own);
    wide = true;
  } else if (pick) {
    if (pick === '.totals svg') what.classList.add('totals', 'totals-share');
    if (pick === '.grids__pair') what.classList.add('grids');
    if (pick === '.chain__row') { what.classList.add('chain'); wide = true; }
    const node = q(pick);
    if (node.tagName === 'VIDEO') { const i = new Image(); i.src = node.poster; what.append(i); } else what.append(node.cloneNode(true));
    if (pick === '.shot__view svg') { what.classList.add('shot'); what.append(q('.shot__out').cloneNode(true)); }
    if (node.tagName === 'IMG') { const i = what.firstChild; i.loading = 'eager'; if (i.width / i.height > 2.4) wide = true; }
  } else {
    const list = [...document.querySelectorAll('.entries h2')].slice(0, 5).map((h) => h.textContent);
    what.innerHTML = `<ul class="plain">${list.map((t) => `<li></li>`).join('')}</ul>`;
    [...what.querySelectorAll('li')].forEach((li, i) => { li.textContent = list[i]; li.style.borderTop = '1px solid var(--rule)'; });
  }
  const share = document.createElement('div');
  share.className = `share${wide ? ' share--wide' : ''}${title.length > 62 ? ' share--long' : ''}`;
  const head = document.createElement('div');
  if (!wide) head.style.alignSelf = 'center';
  const h1 = document.createElement('h1');
  h1.textContent = title;
  const p = document.createElement('p');
  p.className = 'take';
  p.textContent = firstSentences;
  head.append(h1, p);
  const who = document.createElement('p');
  who.className = 'who';
  who.innerHTML = '<b>Faycal Kilali</b> ';
  who.append(role);
  share.append(head, what, who);
  document.body.replaceChildren(share);
  main.remove();
}

const { server, url } = await serve({ dir: root });
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1200, height: 630 }, colorScheme: 'light' });
fs.mkdirSync(path.join(root, 'assets/og'), { recursive: true });
const wanted = pages.filter(([name]) => !only.length || only.includes(name));
const work = async () => {
  const page = await context.newPage();
  while (wanted.length) {
    const [name, p] = wanted.shift();
    await page.goto(url + p, { waitUntil: 'load' });
    await page.evaluate(compose, site.role);
    await page.addStyleTag({ content: css });
    await page.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map((i) => i.decode().catch(() => {}))); });
    const over = await page.evaluate(() => {
      const share = document.querySelector('.share');
      const what = document.querySelector('.what');
      const head = share.firstElementChild;
      const room = () => document.querySelector('.who').getBoundingClientRect().top - 18;
      const bad = () => what.lastElementChild.getBoundingClientRect().bottom > room()
        || what.scrollWidth > what.clientWidth + 1
        || [...what.querySelectorAll('.katex-display > .katex')].some((k) => k.scrollWidth > k.clientWidth + 1);
      const fit = (least) => { for (let z = 1; ; z -= 0.05) { what.style.zoom = z; if (!bad()) return true; if (z <= least) return false; } };
      if (share.matches('.share--wide')) {
        what.style.alignSelf = 'start';
        // A tall formula reads better beside the question than under it.
        if (!fit(0.85)) {
          share.classList.remove('share--wide');
          head.style.alignSelf = 'center';
          what.style.alignSelf = 'center';
        }
      }
      return !fit(0.6) || head.getBoundingClientRect().top < 20;
    });
    if (over) console.warn(`${name}: the content is too tall for the picture`);
    await page.screenshot({ path: path.join(root, `assets/og/${name}.jpg`), type: 'jpeg', quality: 86 });
  }
};
await Promise.all([work(), work(), work()]);
await browser.close();
server.close();
console.log('Previews are in assets/og/.');
