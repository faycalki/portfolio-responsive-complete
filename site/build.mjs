// Builds the math pages into ../math/. Run: npm run build
import fs from 'node:fs';
import path from 'node:path';
import { pinned, projects, site } from './content/site.mjs';
import { fermatFigure } from './lib/figures.mjs';
import { strip } from './lib/html.mjs';
import { page, relative } from './lib/layout.mjs';
import { loadProofs } from './lib/math.mjs';
import * as pages from './lib/pages.mjs';
import { root } from './lib/parts.mjs';
import { buildIndex } from './lib/search-index.mjs';
import { inline } from './lib/tex.mjs';

const out = process.env.OUT ? path.resolve(process.env.OUT) : root;
const read = (p) => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));
const write = (p, text) => {
  const file = path.join(out, p);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
};

// --- Data ------------------------------------------------------------------

const verified = read('site/content/verified/fermat.json');
const proofs = loadProofs();
for (const e of proofs) if (e.project && !projects[e.project]) throw new Error(`${e.id}: unknown project ${e.project}`);

// --- Pages -----------------------------------------------------------------

const figureList = [];
const context = (url, depth) => {
  const c = { u: relative(depth), figures: { push: (f) => figureList.push({ ...f, page: url }) } };
  c.fermatFigure = (o) => fermatFigure(c, verified, o);
  return c;
};

let count = 0;
function add(url, options) {
  write(`${url}index.html`, page({ path: url, ...options }));
  count += 1;
}

add('math/', {
  depth: 1, current: true, scripts: ['filters.js'],
  title: `Math proofs by ${site.name}`,
  description: `${proofs.length} questions in number theory, combinatorics, algebra and calculus, each with the deciding step marked.`,
  image: 'assets/og/math.jpg',
  body: pages.mathPage(context('math/', 1), { proofs }),
});

const excerpts = Object.fromEntries(['miller', 'puzzle'].map((n) => [n, fs.readFileSync(path.join(root, `site/content/excerpts/${n}.py.txt`), 'utf8').trimEnd()]));
for (const e of proofs) {
  const url = `math/${e.id}/`;
  add(url, {
    depth: 2, type: 'article', scripts: ['proof.js', ...(pages.playable[e.id] ? ['play.js'] : [])],
    title: `${e.question} | ${site.name}`,
    description: strip(inline(e.answer)),
    image: `assets/og/${e.id}.jpg`,
    body: pages.proofPage(context(url, 2), e, { proofs, projects, pinned, excerpts }),
  });
}

add('math/search/', {
  depth: 2, scripts: ['search.js'], robots: 'noindex',
  title: `Search the proofs | ${site.name}`,
  description: 'Search the math proofs and their figures.',
  body: pages.searchPage(context('math/search/', 2)),
});

// --- Search index, formula styles ------------------------------------------

const index = buildIndex({ proofs, figures: figureList });
write('assets/data/proofs.json', JSON.stringify(index));

// KaTeX's styles, limited to WOFF2 and to the fonts these pages use.
const katex = path.join(root, 'site/node_modules/katex/dist');
const used = ['Main-Regular', 'Main-Bold', 'Main-Italic', 'Math-Italic', 'Math-BoldItalic', 'AMS-Regular', 'Size1-Regular', 'Size2-Regular', 'Size3-Regular', 'Size4-Regular'];
let css = fs.readFileSync(path.join(katex, 'katex.min.css'), 'utf8')
  .replace(/@font-face\{[^}]*\}/g, (face) => {
    const name = /fonts\/KaTeX_([\w-]+)\.woff2/.exec(face)[1];
    if (!used.includes(name)) return '';
    return face.replace(/src:[^;}]*/, `src:url(fonts/KaTeX_${name}.woff2) format("woff2")`).replace('font-display:block', 'font-display:swap');
  });
css = `/* KaTeX ${read('site/node_modules/katex/package.json').version}, MIT licence, see LICENSE */\n${css}\n`;
write('assets/vendor/katex/katex.css', css);
for (const f of used) {
  fs.mkdirSync(path.join(out, 'assets/vendor/katex/fonts'), { recursive: true });
  fs.copyFileSync(path.join(katex, `fonts/KaTeX_${f}.woff2`), path.join(out, `assets/vendor/katex/fonts/KaTeX_${f}.woff2`));
}
fs.copyFileSync(path.join(katex, '../LICENSE'), path.join(out, 'assets/vendor/katex/LICENSE'));

console.log(`Built ${count} pages: ${proofs.length} proofs and ${index.docs.length} search entries.`);
