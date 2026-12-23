// Builds every page into the repository root. Run: npm run build
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { site, pinned } from './content/site.mjs';
import { projects } from './content/projects.mjs';
import { hide, notes } from './content/repos.mjs';
import { loadProofs } from './lib/math.mjs';
import { page, relative } from './lib/layout.mjs';
import * as parts from './lib/parts.mjs';
import * as pages from './lib/pages.mjs';
import { fermatFigure } from './lib/figures.mjs';
import { scanner, backlog, shot } from './lib/widgets.mjs';
import { buildIndex } from './lib/search-index.mjs';
import { formula, inline } from './lib/tex.mjs';
import { guessChart, openerChart, wordGame, wordStill } from './lib/words.mjs';
import { strip } from './lib/html.mjs';

const root = parts.root;
const out = process.env.OUT ? path.resolve(process.env.OUT) : root;
const read = (p) => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));
const write = (p, text) => {
  const file = path.join(out, p);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
};

// --- Data ------------------------------------------------------------------

const verified = Object.fromEntries(['scanner', 'backlog', 'fermat', 'degree', 'shot', 'words'].map((n) => [n, read(`site/content/verified/${n}.json`)]));
const proofs = loadProofs();

const steam = read('data/steam-stats.json');
const steamDate = steam.updated
  || execFileSync('git', ['log', '-1', '--format=%cI', '--', 'data/steam-stats.json'], { cwd: root, encoding: 'utf8' }).trim();
const stats = { ...steam, updated: steamDate, total: ['floris', 'medieval', 'tainted'].reduce((t, k) => t + steam[k].subs, 0) };

const repoData = read('data/repos.json');
const repos = repoData.repos
  .filter((r) => !hide.includes(r.name) && !r.private)
  .sort((a, b) => b.pushed_at.localeCompare(a.pushed_at));

const ids = new Set(projects.map((p) => p.id));
for (const [name, n] of Object.entries(notes)) {
  if (n.project && !ids.has(n.project)) throw new Error(`repos.mjs: ${name} points at unknown project ${n.project}`);
  if (n.proof && !proofs.some((e) => e.id === n.proof)) throw new Error(`repos.mjs: ${name} points at unknown proof ${n.proof}`);
}
for (const e of proofs) if (e.project && !ids.has(e.project)) throw new Error(`${e.id}: unknown project ${e.project}`);

// --- Pages -----------------------------------------------------------------

const figureList = [];
const context = (url, depth) => {
  const u = relative(depth);
  const c = {
    u,
    verified,
    figures: { push: (f) => figureList.push({ ...f, page: url }) },
    reproduce: parts.reproduce,
  };
  c.scanner = () => scanner(c);
  c.shot = (o) => shot(c, o);
  c.backlog = () => backlog(c, `${pinned.bayes}#L196`);
  c.bars = (o) => parts.bars(c, o);
  c.wordGame = () => wordGame(c);
  c.wordStill = () => wordStill();
  c.guessChart = () => guessChart(c, verified.words);
  c.openerChart = () => openerChart(c, verified.words.openers);
  c.display = (tex) => `<div class="display wide">${formula(tex, { display: true })}</div>`;
  c.fermatFigure = (o) => fermatFigure(c, verified.fermat, o);
  return c;
};

const built = [];
function add(url, options) {
  const { depth, body } = options;
  const html = page({ path: url, ...options, body });
  write(url === '404.html' ? url : `${url}index.html`, html);
  built.push({ url, title: options.title, html });
  return depth;
}

// Facts for search engines. They repeat what the page says, except the email address.
const school = (name) => ({ '@type': 'CollegeOrUniversity', name });
const facts = {
  '@context': 'https://schema.org',
  '@graph': [
    { '@type': 'WebSite', '@id': `${site.url}#website`, url: site.url, name: site.name, alternateName: 'faycalkilali.com', inLanguage: 'en' },
    {
      '@type': 'ProfilePage',
      '@id': `${site.url}#page`,
      url: site.url,
      name: site.name,
      isPartOf: { '@id': `${site.url}#website` },
      mainEntity: {
        '@type': 'Person',
        '@id': `${site.url}#person`,
        name: site.name,
        jobTitle: site.role,
        alternateName: 'faycalki',
        url: site.url,
        address: { '@type': 'PostalAddress', addressLocality: 'Montréal', addressRegion: 'QC', addressCountry: 'CA' },
        affiliation: school(site.degrees[0].school),
        alumniOf: school(site.degrees[1].school),
        knowsAbout: ['Machine learning', 'Data science', 'Software engineering', 'Mathematics'],
        sameAs: [site.github, site.linkedin],
      },
    },
  ],
};

add('', {
  depth: 0, current: 'home', math: true, scripts: ['shot.js'],
  title: `${site.name} | ${site.role}`,
  description: 'Computer Scientist and Mathematician, seeking AI/ML and data science roles. M.Sc. student with an honours degree in both fields. Projects in machine learning, data science and software, with annotated math proofs.',
  head: `\n<script type="application/ld+json">${JSON.stringify(facts)}</script>`,
  body: pages.home(context('', 0), { projects, proofs }),
});

add('projects/', {
  depth: 1, current: 'projects', scripts: ['filters.js', 'stats.js'],
  title: `Projects by ${site.name}`,
  description: `${projects.length} projects in machine learning, data science, software and games, and a list of my public repositories.`,
  image: 'assets/og/projects.jpg',
  body: pages.projectsPage(context('projects/', 1), { projects, repos, notes, stats, fetched: repoData.fetched_at }),
});

const scripts = { 'nhl-expected-goals': ['shot.js'], 'room-scanner': ['scanner.js'], 'bayesian-inference': ['backlog.js'], 'wordle-solver': ['words.js'] };
for (const p of projects) {
  const url = `projects/${p.id}/`;
  add(url, {
    depth: 2, current: 'projects', type: 'article', math: ['bayesian-inference', 'wordle-solver'].includes(p.id),
    scripts: [...(scripts[p.id] || []), ...(p.steam ? ['stats.js'] : [])],
    title: `${p.headline || p.title} | ${site.name}`,
    description: p.summary ? p.summary : [].concat(p.existing)[0].slice(0, 220),
    image: `assets/og/${p.id}.jpg`,
    body: pages.projectPage(context(url, 2), p, { proofs, stats, repos }),
  });
}

add('math/', {
  depth: 1, current: 'math', scripts: ['filters.js'], math: true,
  title: `Math proofs by ${site.name}`,
  description: `${proofs.length} questions in number theory, combinatorics, algebra and calculus, each with the deciding step marked.`,
  image: 'assets/og/math.jpg',
  body: pages.mathPage(context('math/', 1), { proofs }),
});

const excerpts = Object.fromEntries(['miller', 'puzzle'].map((n) => [n, fs.readFileSync(path.join(root, `site/content/excerpts/${n}.py.txt`), 'utf8').trimEnd()]));
for (const e of proofs) {
  const url = `math/${e.id}/`;
  add(url, {
    depth: 2, current: 'math', type: 'article', math: true, scripts: ['proof.js', ...(pages.playable[e.id] ? ['play.js'] : [])],
    title: `${e.question} | ${site.name}`,
    description: strip(inline(e.answer)),
    image: `assets/og/${e.id}.jpg`,
    body: pages.proofPage(context(url, 2), e, { proofs, projects, pinned, excerpts }),
  });
}

add('search/', {
  depth: 1, current: 'search', math: true, scripts: ['search.js'], robots: 'noindex',
  title: `Search | ${site.name}`,
  description: 'Search the projects, math proofs, figures and repositories.',
  body: pages.searchPage(context('search/', 1)),
});

add('resume/', {
  depth: 1, current: 'resume',
  title: `Résumé of ${site.name}`,
  description: 'Résumés for machine learning and software roles, with work, education, awards and skills.',
  body: pages.resumePage(context('resume/', 1)),
});

add('about/', {
  depth: 1,
  title: `About ${site.name}`,
  description: `${site.degree}, based in ${site.place}.`,
  body: pages.aboutPage(context('about/', 1)),
});

add('404.html', {
  depth: 'root', robots: 'noindex',
  title: `Page not found | ${site.name}`,
  description: 'This page does not exist.',
  body: pages.missingPage((p) => `/${p}`),
});

// --- Search index, formula styles ------------------------------------------

const index = buildIndex({ projects, proofs, repos, notes, figures: figureList, pages: built });
write('assets/data/search.json', JSON.stringify(index));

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

console.log(`Built ${built.length} pages: ${projects.length} projects, ${proofs.length} proofs, ${repos.length} repositories, ${index.docs.length} search entries.`);
