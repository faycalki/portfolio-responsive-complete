// Reads the built pages as text. Run npm run build first.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { site } from '../content/site.mjs';
import { loadProofs } from '../lib/math.mjs';

const root = new URL('../../', import.meta.url).pathname;
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const proofs = loadProofs();
const urls = ['math/', 'math/search/', ...proofs.map((e) => `math/${e.id}/`)];
const written = ['', 'projects/', 'evaluations/', 'work/nhl-expected-goals/', 'work/llm-refusal-prediction/', 'work/object-detection/', 'work/word-solver/', 'demos/', 'demos/regression/', 'demos/bayesian-network/', 'demos/room-scanner/', 'demos/guess-the-object/', 'demos/fractals/'];
const pages = new Map(urls.map((u) => [u, read(`${u}index.html`)]));
const everyPage = new Map([...pages, ...written.map((u) => [u, read(`${u}index.html`)])]);
const all = (re, s) => [...s.matchAll(re)].map((m) => m[1]);
const ids = (html) => new Set(all(/\sid="([^"]+)"/g, html));
const unescape = (s) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"');

test('every internal link and file resolves, with its anchor, from any folder', () => {
  let count = 0;
  for (const [u, html] of everyPage) {
    const refs = [...all(/\s(?:href|src|poster|action|data-stats|data-index)="([^"]*)"/g, html)].map(unescape);
    for (const ref of refs) {
      if (/^(https?:|mailto:|data:)/.test(ref)) continue;
      assert.ok(!ref.startsWith('/'), `${u}: ${ref} would break in a subfolder`);
      const target = new URL(ref, `http://x/deep/folder/${u}`);
      assert.ok(target.pathname.startsWith('/deep/folder/'), `${u}: ${ref} leaves the site`);
      const p = decodeURIComponent(target.pathname.slice('/deep/folder/'.length));
      const file = p === '' || p.endsWith('/') ? `${p}index.html` : p;
      assert.ok(fs.existsSync(path.join(root, file)), `${u}: ${ref} does not exist`);
      if (target.hash) assert.ok(ids(read(file)).has(decodeURIComponent(target.hash.slice(1))), `${u}: no place called ${target.hash} in ${file}`);
      count += 1;
    }
  }
  assert.ok(count > everyPage.size * 10);
});

test('scripts only import files that exist', () => {
  for (const f of fs.readdirSync(path.join(root, 'assets/js'))) {
    for (const ref of all(/from '(\.[^']+)'/g, read(`assets/js/${f}`))) assert.ok(fs.existsSync(path.join(root, 'assets/js', ref)), `${f}: ${ref}`);
  }
});

test('each page has its own title and description, one h1 and unique IDs', () => {
  const titles = new Set();
  const descriptions = new Set();
  for (const [u, html] of everyPage) {
    const [title] = all(/<title>([^<]*)<\/title>/g, html);
    const [description] = all(/<meta name="description" content="([^"]*)"/g, html);
    assert.ok(title && !titles.has(title), `${u}: title`);
    assert.ok(description?.length > 25 && !descriptions.has(description), `${u}: description`);
    titles.add(title);
    descriptions.add(description);
    assert.equal(all(/<(h1)[\s>]/g, html).length, 1, `${u}: h1`);
    const list = all(/\sid="([^"]+)"/g, html.replace(/<svg[\s\S]*?<\/svg>/g, ''));
    assert.equal(new Set(list).size, list.length, `${u}: repeated id`);
  }
});

test('the menu and the footer are the same on the math pages and on the pages written by hand', () => {
  // Without the marks for the current page, and with every address seen from the top folder.
  const part = (html, u, tag) => new RegExp(`<${tag} class[^]*?</${tag}>`).exec(html)[0]
    .replace(/ aria-current="\w+"/g, '')
    .replace(/href="(?!https?:|mailto:)([^"]*)"/g, (_, h) => `href="${new URL(h, `http://x/${u}`).pathname}${new URL(h, `http://x/${u}`).hash}"`)
    .replace(/\s+/g, ' ');
  for (const tag of ['header', 'footer']) {
    const wanted = part(read('index.html'), '', tag);
    assert.ok(wanted.includes(site.name) && wanted.includes(site.role));
    for (const u of [...urls, ...written]) assert.equal(part(read(`${u}index.html`), u, tag), wanted, `${u}: ${tag}`);
  }
});

test('every page loads the same version of each style sheet and script', () => {
  const versions = new Map();
  for (const u of [...urls, ...written]) {
    for (const [, name, v] of read(`${u}index.html`).matchAll(/(?:href|src)="[^"]*\/([\w-]+\.(?:css|js))(\?v=\d+)?"/g)) {
      if (name === 'katex.css') continue; // changes only with KaTeX itself
      assert.ok(v, `${u}: ${name} has no version`);
      assert.equal(v, versions.get(name) ?? v, `${u}: ${name}`);
      versions.set(name, v);
    }
  }
  assert.ok(versions.size > 5);
});

test('the math pages are in the menu and not on the home page, apart from the playable puzzle', () => {
  assert.deepEqual(all(/href="(math\/[^"]*)"/g, read('index.html')), ['math/', 'math/sliding-puzzle/']);
});

test('the home page features three demos and counts the rest', () => {
  const home = read('index.html');
  const tries = home.slice(home.indexOf('class="tries"'), home.indexOf('class="tries__credit"'));
  assert.deepEqual(all(/href="([^"]*)"/g, tries), ['demos/regression/', 'demos/room-scanner/', 'demos/guess-the-object/', 'demos/']);
  const rows = all(/<h2><a href="([^"]*)"/g, read('demos/index.html'));
  assert.match(tries, new RegExp(`See all ${rows.length} demos`));
});

test('experience holds the jobs, each fact is on the home page once, and links to old names still work', () => {
  const home = read('index.html');
  const part = (id) => home.slice(home.indexOf(`<section class="section" id="${id}"`)).split('</section>')[0];
  assert.deepEqual(all(/<h3>([^<]*)<\/h3>/g, part('experience')), ['Teaching Assistant', 'Founder &amp; Full-Stack Developer', 'Peer Tutor (Mathematics &amp; Computer Science)', 'Technical Lead', 'Leadership']);
  assert.match(part('projects'), /<h2 id="work">Selected projects/);
  for (const [id, text] of [['experience', 'Grew to 62 members'], ['experience', 'Led recruitment at club fairs'], ['experience', '$4,000 TD Ignite Grant'], ['projects', 'multilingual educational game'], ['software', 'Managed distributed volunteer teams'], ['skills', 'Certifications: '], ['coursework', 'Fundamentals of Machine Learning'], ['coursework', 'Real Analysis']]) {
    assert.ok(part(id).includes(text), text);
    assert.equal(home.split(text).length, 2, text);
  }
  // The degrees are only at the top.
  const degrees = home.split('<ul class="hero__degrees" id="education">')[1].split('</ul>')[0];
  for (const text of ['M.Sc. Computer Science (with Co-op)', 'B.Sc. (Honours) Computer Science and Mathematics', 'Co-op: 6+ month internship', 'Focus: Artificial Intelligence', 'UdeM Exemption Scholarship']) {
    assert.ok(degrees.includes(text), text);
    assert.equal(home.split('<main')[1].split(text).length, 2, text);
  }
});

test('the menu marks the demos page and the pages in it', () => {
  const current = (u) => all(/<a href="[^"]*demos\/" aria-current="(\w+)">Demos/g, read(`${u}index.html`));
  assert.deepEqual(current('demos/'), ['page']);
  assert.deepEqual(current('demos/regression/'), ['true']);
  assert.deepEqual(current('projects/'), []);
  assert.match(read('projects/index.html'), /<a href="\.\.\/#projects" aria-current="true">Projects</);
});

test('each proof has a share picture of the right size', () => {
  for (const [u, html] of pages) {
    if (u === 'math/search/') continue; // not meant to be shared or found
    const [og] = all(/<meta property="og:image" content="([^"]*)"/g, html);
    assert.ok(og.startsWith(site.url), `${u}: ${og}`);
    const b = fs.readFileSync(path.join(root, og.slice(site.url.length)));
    let i = 2;
    while (![0xc0, 0xc2].includes(b[i + 1])) i += 2 + b.readUInt16BE(i + 2);
    assert.deepEqual([b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)], [1200, 630], u);
    if (proofs.some((e) => u === `math/${e.id}/`)) assert.ok(og.endsWith(`/${u.split('/')[1]}.jpg`), `${u} uses ${og}`);
  }
});

test('pictures have alternative text and reserve their space', () => {
  for (const [u, html] of pages) {
    for (const [tag] of html.matchAll(/<img[^>]*>/g)) {
      assert.match(tag, /alt="[^"]+"/, u);
      assert.match(tag, /width="\d+" height="\d+"/, u);
    }
  }
});

test('links to code name one commit, so line numbers stay right', () => {
  for (const [u, html] of pages) {
    for (const href of all(/href="(https:\/\/github\.com\/[^"]*#L\d[^"]*)"/g, html)) assert.match(href, /\/blob\/[0-9a-f]{40}\//, `${u}: ${href}`);
  }
});

test('no outside scripts, styles, fonts or trackers', () => {
  for (const [u, html] of pages) {
    assert.deepEqual(all(/<(?:script|img|iframe|source|video)[^>]*\ssrc="(https?:[^"]*)"/g, html), [], u);
    assert.deepEqual(all(/<link rel="(?:stylesheet|preload)" href="(https?:[^"]*)"/g, html), [], u);
  }
  for (const f of ['assets/css/styles.css', 'assets/css/math.css', 'assets/vendor/katex/katex.css']) assert.deepEqual(all(/url\((https?:[^)]*)\)/g, read(f)), [], f);
});

test('private details stay out of the pages and the search data', () => {
  const text = [...pages.values(), read('assets/data/proofs.json')].join('\n');
  assert.doesNotMatch(text, /[\w.]+@(?:gmail|outlook|hotmail)\.com/);
  assert.doesNotMatch(text, /\b\d{3}[-. ]\d{3}[-. ]\d{4}\b/);
});

test('nothing on the site mentions a bound on the moves of the sliding puzzle', () => {
  for (const u of ['projects/', 'math/', 'math/sliding-puzzle/']) assert.doesNotMatch(read(`${u}index.html`), /bound on the (number of )?moves|minimum (number of )?moves/i, u);
});

test('each proof states its kind, its author’s claim and its source, and marks one decisive step', () => {
  for (const e of proofs) {
    const html = pages.get(`math/${e.id}/`);
    assert.equal(all(/class="step (step--decisive)"/g, html).length, 1, e.id);
    assert.match(e.claim, /^My (proof of a known result|solution to a known exercise)$/, e.id);
    assert.ok(html.includes(e.source || 'Martin Liebeck'), e.id);
    assert.ok(html.includes(e.claim), e.id);
    for (const s of e.steps) assert.ok(html.includes(`id="tex-${s.n}"`), e.id);
  }
});

test('the sitemap lists every page that may be found, and nothing else', () => {
  const listed = all(/<loc>([^<]*)<\/loc>/g, read('sitemap.xml')).map((l) => l.slice(site.url.length)).sort();
  assert.deepEqual(listed, [...urls, ...written].filter((u) => u !== 'math/search/').sort(), 'Commit the pages, then run scripts/update_sitemap.py');
});
