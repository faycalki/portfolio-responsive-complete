// Draws the picture that appears when a page is shared. Run after npm run build:
//   npm run previews            all math pages
//   npm run previews -- subset-sum
// Each picture shows the page's question and a real figure or formula from it.
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { site } from './content/site.mjs';
import { serve } from './serve.mjs';

const root = new URL('../', import.meta.url).pathname;
const { chromium } = createRequire(import.meta.url)('playwright');
const only = process.argv.slice(2);

const pages = [['math', 'math/']];
for (const d of fs.readdirSync(path.join(root, 'math'), { withFileTypes: true })) if (d.isDirectory() && d.name !== 'search') pages.push([d.name, `math/${d.name}/`]);

const css = `
  html, body { width: 1200px; height: 630px; overflow: hidden; }
  .share { position: absolute; inset: 0; display: grid; grid-template-columns: 1fr 500px; gap: 0 56px; padding: 52px 60px 40px; grid-template-rows: 1fr auto; background: var(--bg); }
  .share--wide { grid-template-columns: 1fr; grid-template-rows: auto minmax(0, 1fr) auto; row-gap: 26px; }
  .share h1 { font-size: 54px; line-height: 1.08; max-width: none; }
  .share--long h1 { font-size: 45px; }
  .share p.take { font-size: 27px; line-height: 1.4; margin-top: 22px; }
  .share .who { grid-column: 1 / -1; margin: 0 -60px -40px; padding: 20px 60px; font-size: 25px; background: var(--panel); color: var(--on-panel); }
  .share .who b { margin-right: 14px; font-size: 28px; }
  .share .what { align-self: center; min-width: 0; font-size: 25px; }
  .share .what > svg { width: 100%; height: auto; max-height: 440px; border: 1px solid var(--muted); }
  .share .cells { stroke: var(--ink); } .share .cells ~ text { fill: var(--ink); font-size: 20px; } .share .goals-share > svg { border: 0; }
  .share .play { margin: 0; }
  .share .totals-share { max-width: none; margin: 0; } .share .totals-share > svg { border: 0; }
  .share .grids { max-width: none; margin: 0; } .share .grids__pair { gap: 34px; } .share .grids__name { font-size: 21px; }
  .share .start { margin: 0; } .share .start a { font-size: 25px; text-decoration: none; } .share .start ul { margin: 0; gap: 26px 40px; }
  .share .own { position: relative; padding-left: 26px; font-size: 27px; } .share .own::before { content: ""; position: absolute; inset: 0 auto 0 0; width: 11px; border: 4px solid var(--mark); border-right: 0; }
  .share .display { overflow: visible; }`;

function compose(role) {
  const q = (s) => document.querySelector(s);
  const main = q('main');
  const title = q('main h1').textContent;
  const text = q('.answer').textContent.trim();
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
  const pick = ['.play__view svg', '#two-colours svg', '.grids__pair', '.totals svg', '.goals svg', '.step--decisive .own', '.start'].find((s) => q(s));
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
  } else {
    if (pick === '.totals svg') what.classList.add('totals', 'totals-share');
    if (pick === '.goals svg') what.classList.add('goals-share');
    if (pick === '.play__view svg') what.classList.add('play');
    if (pick === '.grids__pair') what.classList.add('grids');
    what.append(q(pick).cloneNode(true));
  }
  const share = document.createElement('div');
  share.className = `math share${wide ? ' share--wide' : ''}${title.length > 62 ? ' share--long' : ''}`;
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
      return !fit(0.5) || head.getBoundingClientRect().top < 20;
    });
    if (over) console.warn(`${name}: the content is too tall for the picture`);
    await page.screenshot({ path: path.join(root, `assets/og/${name}.jpg`), type: 'jpeg', quality: 86 });
  }
};
await Promise.all([work(), work(), work()]);
await browser.close();
server.close();
console.log('Previews are in assets/og/.');
