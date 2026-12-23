// The body of each page.
import { site } from '../content/site.mjs';
import { about, education, work, awards, skills, skillsIntro } from '../content/background.mjs';
import { areas } from '../content/projects.mjs';
import { esc, list, longDate, number, slug } from './html.mjs';
import { figure, image, link } from './parts.mjs';
import { blocks, inline, renderStep } from './tex.mjs';
import { boundedFigure, fermatFigure, fibonacciFigure, subsetSumFigure, twoColourFigure } from './figures.mjs';
import { circleFigure, puzzleFigure, salamanderFigure, shuffleFigure, tangentFigure } from './play.mjs';
import { chainStill, shot } from './widgets.mjs';

const mail = `<span class="mail"><a href="mailto:${site.email}">${site.email}</a> <button type="button" class="copy js-only" data-copy="${site.email}">Copy</button></span>`;

const lead = (text) => /^(.*?)\.(?: |$)/.exec(text)[1];

// --- Home ------------------------------------------------------------------

export function home(c, { projects, proofs }) {
  const by = Object.fromEntries(projects.map((p) => [p.id, p]));
  // The projects shown with a picture, then the other AI and data projects as a list.
  const shown = ['nhl-expected-goals', 'llm-refusal-prediction', 'wordle-solver', 'bayesian-inference'];
  const more = projects.filter((p) => ['ml', 'data'].includes(p.area) && !shown.includes(p.id));
  const fermat = proofs.find((p) => p.id === 'fermat-561');
  const decisive = fermat.steps[fermat.decisive - 1];
  const resume = site.resumes[0];

  const row = (p, media, first) => `<article class="row${first ? ' row--first' : ''}">
    <div class="row__text">
      <h3><a href="${c.u(`projects/${p.id}/`)}">${esc(p.headline)}</a></h3>
      <p>${esc(p.summary)}${p.result ? ` ${esc(p.result)}` : ''}</p>
      <p class="row__role">${esc(p.title)}. ${esc(p.role)}. ${esc(p.tools.slice(0, 4).join(', '))}.</p>
      <p>${link(c, p.action, 'go')}</p>
    </div>
    ${media}
  </article>`;

  return `
<section class="hero" id="home">
  <div class="hero__text">
    <h1>${site.name}</h1>
    <p class="hero__title">${site.role}</p>
    <ul class="hero__degrees">
      ${site.degrees.map((d) => `<li><b>${d.name}</b> <span>${d.school}, ${d.years}</span></li>`).join('\n      ')}
    </ul>
    <p class="hero__role"><b>${site.seeking}</b><br>${site.place}</p>
    <p class="hero__say">I built the features, baseline models and prediction API for a team project that estimates how likely a hockey shot is to become a goal. My best baseline reached 0.714 ROC AUC on a season it had never seen.</p>
    <p class="actions"><a class="button button--first" href="${c.u('projects/nhl-expected-goals/')}">See the shot model</a> <a class="button" href="${resume.url}">View résumé</a> <a class="button" href="#contact">Contact</a></p>
    <p class="hero__links">${mail} <a href="${site.github}">GitHub</a> <a href="${site.linkedin}">LinkedIn</a></p>
  </div>
  ${shot(c)}
</section>

<section class="picks" id="projects">
  <span id="selected-projects"></span>
  <h2>AI and machine learning projects</h2>
  ${row(by['nhl-expected-goals'], figure({ c, id: 'home-roc', tall: 380, ...pick(by['nhl-expected-goals'].image) }), true)}
  ${row(by['llm-refusal-prediction'], figure({ c, id: 'home-pairs', ...pick(by['llm-refusal-prediction'].image) }))}
  ${row(by['wordle-solver'], c.wordStill())}
  ${row(by['bayesian-inference'], chainStill(c))}
  <ul class="more">
    ${more.map((p) => `<li><h3><a href="${c.u(`projects/${p.id}/`)}">${esc(p.title)}</a></h3><p>${esc(p.brief || p.summary)}</p></li>`).join('\n    ')}
  </ul>
  <p><a class="go" href="${c.u('projects/')}">All ${projects.length} projects, with my software and games</a></p>
</section>

<section class="excerpt" id="math">
  <h2>${esc(fermat.question)}</h2>
  <p class="answer">${inline(fermat.answer)} I proved it by checking one prime at a time.</p>
  <div class="excerpt__sheet">
    <div class="step step--decisive">
      <span class="gutter"><span class="n">${decisive.n}</span></span>
      <div class="step__text">
        <h3 class="step__title">${esc(decisive.title)} <span class="flag">Decisive step</span></h3>
        ${renderStep(decisive, fermat.refs)}
      </div>
    </div>
    <div class="excerpt__side">
      <aside class="margin"><span class="n">${decisive.n}</span> ${blocks(decisive.note, fermat.refs)}</aside>
      ${c.fermatFigure({ id: 'fermat-figure' })}
    </div>
  </div>
  <p><a class="go" href="${c.u(`math/fermat-561/#step-${decisive.n}`)}">Read the proof from this step</a></p>
  <p class="after">My RSA key generator needs a test that does not fall for this. <a href="${c.u('projects/rsa-encryption/')}">It uses Miller’s</a>. More questions I worked through: ${proofs.filter((p) => p.featured > 1).slice(0, 2).map((p) => `<a href="${c.u(`math/${p.id}/`)}">${esc(p.question)}</a>`).join(' ')} <a href="${c.u('math/')}">See all ${proofs.length}</a>.</p>
</section>

<section class="background" id="education">
  <h2>Experience and education</h2>
  <span id="work"></span><span id="skills"></span><span id="awards"></span>
  <dl class="timeline">
    ${work.map((w) => `<div><dt>${w.date}</dt><dd>${lead(w.text)}</dd></div>`).join('\n    ')}
    ${education.filter((e) => e.date).map((e) => `<div><dt>${e.date}</dt><dd>${e.title}, ${e.place.trim()}</dd></div>`).join('\n    ')}
  </dl>
  <p><a class="go" href="${c.u('resume/')}">Details, coursework, awards and skills</a></p>
</section>

<section class="contact" id="contact">
  <span id="about"></span>
  <h2>Contact</h2>
  <p>To get in touch, please email me at ${mail}</p>
  <ul class="plain">
    ${site.resumes.map((r) => `<li><a href="${r.url}">${r.label} (PDF)</a> <span>${r.note}</span></li>`).join('\n    ')}
    <li><a href="${site.linkedin}">LinkedIn</a></li>
    <li><a href="${site.github}">GitHub</a></li>
    <li><a href="${c.u('about/')}">About me</a></li>
  </ul>
</section>`;
}

const pick = ({ src, alt, caption, contain }) => ({ src, alt, caption, contain });

// --- Projects --------------------------------------------------------------

const crumbs = (c, href, label) => `<p class="crumbs"><a href="${c.u(href)}">${label}</a></p>`;

const known = (p) => [].concat(p.existing || []);

export function projectPage(c, p, { proofs, stats, repos }) {
  const facts = [
    ['My role', esc(p.role)],
    p.team && ['People', esc(p.team)],
    ['Year', p.year],
    ['Tools', esc(p.tools.join(', '))],
  ].filter(Boolean);
  const repo = p.repo && repos.find((r) => r.name === p.repo);
  const repoUrl = `${site.github}/${p.repo}`;
  // A repository that is no longer public keeps its page but loses its links.
  const closed = p.repo && !repo;
  const links = (p.links || []).filter((l) => !closed || !l.href.startsWith(repoUrl));
  if (p.repo && !closed && !links.some((l) => l.href === repoUrl)) links.unshift({ label: 'Repository', href: repoUrl });
  const math = proofs.filter((e) => e.project === p.id);
  const s = p.steam && stats[p.steam];
  const body = p.body ? p.body(c) : '';
  // A long page gets a list of its sections.
  const parts = [...body.matchAll(/<h2 id="([^"]+)">([^<]+)<\/h2>/g)];
  const media = !p.body && p.image ? (p.video
    ? `<figure class="plate" id="media"><video controls muted loop playsinline preload="none" poster="${c.u(p.image.src)}" width="960" height="520" aria-label="${esc(p.image.alt)}"><source src="${c.u(p.video)}" type="video/mp4"></video><figcaption>${esc(p.image.caption)}</figcaption></figure>`
    : figure({ c, id: 'media', lazy: false, ...pick(p.image) })) : '';
  if (p.video) c.figures?.push({ id: 'media', caption: p.image.caption, alt: p.image.alt });
  return `
<article class="project">
  ${crumbs(c, 'projects/', 'All projects')}
  <header class="lede">
    <h1>${esc(p.headline || p.title)}</h1>
    ${p.summary ? `<p class="answer">${esc(p.summary)}${p.result ? ` ${esc(p.result)}` : ''}</p>` : ''}
  </header>
  <aside class="meta" aria-label="About the project">
    <dl>${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
    ${parts.length > 6 ? `<nav aria-labelledby="on-this-page"><h2 id="on-this-page">On this page</h2>
    <ul class="plain">${parts.map(([, id, title]) => `<li><a href="#${id}">${title}</a></li>`).join('')}</ul></nav>` : ''}
    ${links.length ? `<h2>Code and links</h2>
    <ul class="plain">${links.map((l) => `<li>${link(c, l)}</li>`).join('')}</ul>` : ''}
    ${closed ? '<p class="fine">The repository is not public at the moment.</p>' : ''}
    ${repo && repo.fork ? '<p class="fine">The repository is a fork on GitHub.</p>' : ''}
    ${math.length ? `<h2>Related ${math.length === 1 ? 'proof' : 'proofs'}</h2>
    <ul class="plain">${math.map((e) => `<li><a href="${c.u(`math/${e.id}/`)}">${esc(e.question)}</a></li>`).join('')}</ul>` : ''}
  </aside>
  <div class="project__body">
  ${body}
  ${media}
  ${known(p).length ? `${p.body ? '<h2 id="overview">Overview</h2>\n  ' : ''}${known(p).map((t) => `<p>${esc(t)}</p>`).join('\n  ')}` : ''}
  ${s ? `<div class="table-wrap"><table class="stats" data-stats="${c.u('data/steam-stats.json')}"><caption>Steam Workshop, <span data-stat="updated">${longDate(stats.updated)}</span></caption><tbody>
    <tr><th scope="row">Current subscribers</th><td class="num" data-stat="${p.steam}.subs">${number(s.subs)}</td></tr>
    <tr><th scope="row">Total subscribers over time</th><td class="num" data-stat="${p.steam}.lifetimeSubs">${number(s.lifetimeSubs)}</td></tr>
    <tr><th scope="row">Unique visitors</th><td class="num" data-stat="${p.steam}.views">${number(s.views)}</td></tr>
    <tr><th scope="row">Favourites</th><td class="num" data-stat="${p.steam}.favs">${number(s.favs)}</td></tr>
  </tbody></table></div>` : ''}
  </div>
</article>`;
}

const select = (name, label, options) => `<label>${label} <select name="${name}"><option value="">All</option>${options.map(([v, t]) => `<option value="${esc(v)}">${esc(t)}</option>`).join('')}</select></label>`;

const uniq = (xs) => [...new Set(xs)].sort((a, b) => a.localeCompare(b));

export const searchForm = (c, { kind, placeholder, label }) => `<form class="find" action="${c.u('search/')}" role="search">
    <label for="q">${label}</label>
    <div><input id="q" type="search" name="q" placeholder="${esc(placeholder)}" autocomplete="off" autocapitalize="off" spellcheck="false">${kind ? `<input type="hidden" name="kind" value="${kind}">` : ''}<button type="submit">Search</button></div>
  </form>`;

export function projectsPage(c, { projects, repos, notes, stats, fetched }) {
  const tools = uniq(projects.flatMap((p) => p.tools));
  const names = { coursework: 'Coursework', team: 'Team', exercise: 'Guided exercise' };
  return `
<h1>Projects</h1>
<p class="answer">Machine learning and data science come first. Software, mathematics in code and games follow.</p>
${searchForm(c, { kind: '', label: 'Search projects, code topics and proofs', placeholder: 'For example: overfitting' })}
<form class="filters js-only" data-filters="#project-list">
  ${select('area', 'Area', Object.entries(areas))}
  ${select('tool', 'Tool', tools.map((t) => [t, t]))}
  <output data-count aria-live="polite">${projects.length} projects</output>
</form>
<ul class="entries" id="project-list" data-noun="project">
${projects.map((p) => `  <li data-area="${p.area}" data-tool="${esc(p.tools.join('|'))}">
    <h2><a href="${c.u(`projects/${p.id}/`)}">${esc(p.headline || p.title)}</a></h2>
    <p>${esc(p.summary || known(p)[0])}</p>
    <p class="fine">${p.headline ? `${esc(p.title)}. ` : ''}${esc(areas[p.area])}, ${p.year}. ${esc(p.role)}.</p>
  </li>`).join('\n')}
</ul>

<section class="shipped" id="shipped">
  <h2>Software people use</h2>
  <p>I led the development of three open source overhauls of the game Mount &amp; Blade: Warband. Together they have <b data-stat="total">${number(stats.total)}</b> current subscribers on Steam.</p>
  <div class="table-wrap"><table class="stats" data-stats="${c.u('data/steam-stats.json')}">
    <thead><tr><th scope="col">Release</th><th scope="col">My role</th><th scope="col" class="num">Current subscribers</th></tr></thead>
    <tbody>${projects.filter((p) => p.steam).map((p) => `<tr><th scope="row"><a href="${c.u(`projects/${p.id}/`)}">${esc(p.title)}</a></th><td>${esc(p.role)}</td><td class="num" data-stat="${p.steam}.subs">${number(stats[p.steam].subs)}</td></tr>`).join('')}</tbody>
  </table></div>
  <p class="fine">Steam Workshop figures, <span data-stat="updated">${longDate(stats.updated)}</span>. One person can subscribe to more than one release.</p>
</section>

<section id="repositories">
  <h2>Public repositories</h2>
  <p>${repos.length} public repositories from <a href="${site.github}">my GitHub account</a>, newest activity first. List updated ${longDate(fetched)}.</p>
  <ul class="repos">
${repos.map((r) => {
    const n = notes[r.name] || {};
    const tags = [...(n.labels || []).map((l) => names[l]), r.fork && 'Fork', r.archived && 'Archived'].filter(Boolean);
    return `    <li id="repo-${slug(r.name)}"><a href="${esc(r.url)}">${esc(r.name)}</a>${tags.map((t) => ` <span class="tag">${t}</span>`).join('')}<br>${esc(n.about || r.description || 'No description on GitHub.')}${n.project ? ` <a href="${c.u(`projects/${n.project}/`)}">Project page</a>` : ''}${n.proof ? ` <a href="${c.u(`math/${n.proof}/`)}">Proof and puzzle</a>` : ''}</li>`;
  }).join('\n')}
  </ul>
</section>`;
}

// --- Mathematics -----------------------------------------------------------

const figures = {
  'fermat-561': (c) => c.fermatFigure({ id: 'grid' }),
  'subset-sum': (c) => subsetSumFigure(c),
  'two-colours': (c) => twoColourFigure(c),
  'bounded-regions': (c) => boundedFigure(c),
  'fibonacci-fraction': (c) => fibonacciFigure(c),
};

// Proofs that can be played with. The figure stands above the proof, because it explains the question.
export const playable = {
  'card-shuffle': shuffleFigure,
  'sliding-puzzle': puzzleFigure,
  'tangent-lines': tangentFigure,
  'circle-regions': circleFigure,
  salamanders: salamanderFigure,
};

const related = {
  'fermat-561': {
    title: 'Miller’s test in my RSA code',
    text: 'The proof shows why my key generator could not rely on Fermat’s test. This is the loop it uses instead, from 2021, with the printed messages left out.',
    excerpt: 'miller',
    href: (pinned) => `${pinned.rsa}/Modules/primality_tester_impl.py#L58-L118`,
  },
  'sliding-puzzle': {
    title: 'The same test in my program from 2021',
    made: (pinned) => `Made before AI became popular. I published <a href="${pinned.puzzleRepo}">my program built on this proof</a> on <time datetime="2021-06-15">15 June 2021</time>, 17 months before ChatGPT.`,
    text: [
      'The program takes a square puzzle of any size. It breaks the rearrangement into cycles to find out whether it is even or odd, and compares that with the steps of the empty square. The board on this page uses the same rule.',
      'The proof shows that a position where the two differ can never be solved. The program also says that every other position can be solved. For 3 × 3 that was checked for this page: on all 362,880 positions the program agrees with an exact search, and 181,440 of them can be solved. For larger squares it is a theorem from 1879 by Johnson and Story.',
    ],
    excerpt: 'puzzle',
    href: (pinned) => `${pinned.puzzle}/sliding_puzzle_impl.py#L206-L219`,
  },
};

const liebeck = 'notes on Martin Liebeck’s <i>A Concise Introduction to Pure Mathematics</i>.';
const origin = (e) => {
  if (e.source) return `${esc(e.source)}: ${esc(e.exercise[0].toLowerCase() + e.exercise.slice(1))}.`;
  if (e.exercise.includes('Custom')) return `From my own problem in the notes on ${esc(e.exercise.split(',')[0])} of my ${liebeck}`;
  return `${esc(e.exercise)} of my ${liebeck}`;
};

export function proofPage(c, e, { proofs, projects, pinned, excerpts }) {
  const project = e.project && projects.find((p) => p.id === e.project);
  const rel = related[e.id];
  const i = proofs.indexOf(e);
  const next = proofs[(i + 1) % proofs.length];
  const step = (s) => {
    const n = `<span class="n">${s.n}</span>`;
    return `<section class="step${s.decisive ? ' step--decisive' : ''}" id="step-${s.n}" aria-labelledby="t-${s.n}">
      <span class="gutter" aria-hidden="true">${n}</span>
      <div class="step__text">
        <h2 class="step__title" id="t-${s.n}"><span class="sr">Step ${s.n}: </span>${esc(s.title)}${s.decisive ? ' <span class="flag">Decisive step</span>' : ''}</h2>
        <div class="own">${renderStep(s, e.refs)}</div>
      </div>
      ${s.note || s.defs.length ? `<aside class="margin" aria-label="Notes on step ${s.n}">
        ${s.note ? `<div class="margin__note">${n} ${blocks(s.note, e.refs)}</div>` : ''}
        ${s.defs.map((d) => `<details><summary>${inline(d.term)}</summary>${blocks(d.text)}</details>`).join('\n        ')}
      </aside>` : ''}
    </section>${s.decisive && figures[e.id] ? `
    <div class="step step--figure">${figures[e.id](c)}</div>` : ''}`;
  };
  return `
<article class="proof" data-proof="${e.id}">
  <div class="crumbs"><a href="${c.u('math/')}">All math proofs</a> <a href="${c.u('search/')}" data-back hidden>Back to the search results</a></div>
  <header class="lede">
    <h1>${esc(e.question)}</h1>
    <p class="answer">${inline(e.answer)}</p>${rel?.made ? `
    <p class="made">${rel.made(pinned)}</p>` : ''}
  </header>
  <div class="tools js-only">
    <button type="button" data-annotations>Hide annotations</button>
    <button type="button" data-open="latex" aria-expanded="false" aria-controls="latex">LaTeX source</button>
    ${rel ? '<button type="button" data-open="related" aria-expanded="false" aria-controls="related">Related code</button>' : ''}
  </div>
  <div class="claim">
    <h2>What is proved</h2>
    ${blocks(e.statement, e.refs)}
  </div>
  ${playable[e.id] ? playable[e.id](c, e) : ''}
  ${e.steps.length > 3 ? `<nav class="outline" aria-label="Steps"><ol>${e.steps.map((s) => `<li><a href="#step-${s.n}">${esc(s.title)}</a>${s.decisive ? ' <span class="flag">Decisive step</span>' : ''}</li>`).join('')}</ol></nav>` : ''}
  <div class="sheet">
    ${e.steps.map(step).join('\n    ')}
  </div>
  <section class="source" id="source">
    <h2>About this ${e.kind}</h2>
    <p>${esc(e.claim)}. ${origin(e)} The question is restated in new words. The argument is as I wrote it in LaTeX, ${e.year ? `in ${esc(e.year)}` : esc(e.dated || 'undated')}${e.fixes.length ? `, with ${e.fixes.length === 1 ? 'one slip' : `${e.fixes.length} slips`} corrected` : ''}. The step titles, numbers and margin notes were added for this site.${e.steps.some((s) => s.shown.length > 1) ? ' The mark […] shows where a repeated or unused passage is left out.' : ''}</p>
    ${e.fixes.length ? `<details><summary>Corrections</summary><ul>${e.fixes.map((f) => `<li>Step ${f.step}: <code>${esc(f.from)}</code> is shown as <code>${esc(f.to)}</code></li>`).join('')}</ul></details>` : ''}
    <p>Topics: ${e.topics.map((t) => `<a href="${c.u(`math/?topic=${encodeURIComponent(t)}`)}">${esc(t)}</a>`).join(', ')}. Techniques: ${e.techniques.map((t) => `<a href="${c.u(`math/?technique=${encodeURIComponent(t)}`)}">${esc(t)}</a>`).join(', ')}.</p>
    ${project ? `<p>Connected project: <a href="${c.u(`projects/${project.id}/`)}">${esc(project.title)}</a></p>` : ''}
    <p>Next: <a href="${c.u(`math/${next.id}/`)}">${esc(next.question)}</a></p>
  </section>
  <section class="pane" id="latex" data-pane aria-labelledby="latex-title" tabindex="-1">
    <div class="pane__head"><h2 id="latex-title">LaTeX source</h2> <button type="button" class="copy js-only" data-copy-from="#latex pre">Copy all</button> <button type="button" class="js-only" data-close>Close</button></div>
    ${e.steps.map((s) => `<div class="tex" data-step="${s.n}"><h3>Step ${s.n}: ${esc(s.title)}</h3> <button type="button" class="copy js-only" data-copy-from="#tex-${s.n}">Copy</button><pre id="tex-${s.n}"><code>${esc(s.source.join('\n\n% [...]\n\n'))}</code></pre></div>`).join('\n    ')}
  </section>
  ${rel ? `<section class="pane" id="related" data-pane aria-labelledby="related-title" tabindex="-1">
    <div class="pane__head"><h2 id="related-title">${esc(rel.title)}</h2> <button type="button" class="js-only" data-close>Close</button></div>
    ${[rel.text].flat().map((t) => `<p>${esc(t)}</p>`).join('\n    ')}
    <pre><code>${esc(excerpts[rel.excerpt])}</code></pre>
    <p><a href="${rel.href(pinned)}">See it in the file</a></p>
  </section>` : ''}
</article>`;
}

export function mathPage(c, { proofs }) {
  const topics = uniq(proofs.flatMap((p) => p.topics));
  const techniques = uniq(proofs.flatMap((p) => p.techniques));
  const kinds = uniq(proofs.map((p) => p.kind));
  const years = uniq(proofs.map((p) => p.year).filter(Boolean));
  const cap = (s) => s[0].toUpperCase() + s.slice(1);
  const top = proofs.filter((p) => p.featured).slice(0, 6);
  return `
<h1>Math proofs</h1>
<p class="answer">Questions I worked through in LaTeX. Each page marks the step that decides the answer.</p>
<section class="start" id="start">
  <h2>Start with one of these</h2>
  <ul>${top.map((p) => `<li><a href="${c.u(`math/${p.id}/`)}">${esc(p.question)}</a><p>${inline(p.answer)}</p></li>`).join('')}</ul>
</section>
<section id="all">
  <h2>All ${proofs.length}</h2>
  ${searchForm(c, { kind: 'proof', label: 'Search the proofs', placeholder: 'For example: \\forall, remainder, 561' })}
  <form class="filters js-only" data-filters="#proof-list">
    ${select('topic', 'Topic', topics.map((t) => [t, cap(t)]))}
    ${select('technique', 'Technique', techniques.map((t) => [t, cap(t)]))}
    ${select('type', 'Type', kinds.map((t) => [t, cap(t)]))}
    ${years.length ? select('year', 'Year', years.map((t) => [t, t])) : ''}
    <output data-count aria-live="polite">${proofs.length} entries</output>
  </form>
  <ul class="entries" id="proof-list" data-noun="entry" data-nouns="entries">
${proofs.map((p) => `    <li data-topic="${esc(p.topics.join('|'))}" data-technique="${esc(p.techniques.join('|'))}" data-type="${esc(p.kind)}"${p.year ? ` data-year="${esc(p.year)}"` : ''}>
      <h3><a href="${c.u(`math/${p.id}/`)}">${esc(p.question)}</a></h3>
      <p>${esc(p.title)}.</p>
      <p class="fine">${cap(esc(p.kind))}. ${cap(esc(p.topics.join(', ')))}. ${cap(esc(p.techniques.join(', ')))}.</p>
    </li>`).join('\n')}
  </ul>
  <p class="fine">All of them are my own solutions to known results and exercises, not new theorems. ${years.length ? 'Entries without a year are undated in my notes.' : 'The originals carry no dates, so none are shown.'}</p>
</section>`;
}

// --- Other pages -----------------------------------------------------------

export function searchPage(c) {
  return `
<h1>Search</h1>
<form class="find" role="search" data-search data-index="${c.u('assets/data/search.json')}" data-root="${c.u('')}">
  <label for="q">Words, a question, an exercise number or pasted LaTeX</label>
  <div><input id="q" type="search" name="q" autocomplete="off" autocapitalize="off" spellcheck="false"><button type="submit">Search</button></div>
  <fieldset class="kinds"><legend>Show</legend>
    ${[['', 'Everything'], ['project', 'Projects'], ['proof', 'Proofs'], ['figure', 'Figures'], ['repository', 'Repositories']].map(([v, t]) => `<label><input type="radio" name="kind" value="${v}"${v ? '' : ' checked'}> ${t}</label>`).join('\n    ')}
  </fieldset>
</form>
<p class="fine" data-hint>Try <a href="?q=%5Cforall">\\forall</a>, <a href="?q=pigeonhole">pigeonhole</a>, <a href="?q=why+does+the+model+overfit">why does the model overfit</a> or <a href="?q=Chapter+14+Exercise+3">Chapter 14 Exercise 3</a>.</p>
<p data-status aria-live="polite"></p>
<ol class="results" data-results></ol>
<noscript><p>Search needs JavaScript. You can browse <a href="${c.u('projects/')}">all projects</a> and <a href="${c.u('math/')}">all math proofs</a> without it.</p></noscript>`;
}

export function resumePage(c) {
  const item = (o) => `<div class="item"><h3>${o.title}</h3>${o.place || o.date ? `<p class="fine">${[o.place.trim(), o.date].filter(Boolean).join(', ')}</p>` : ''}${o.text ? `<p>${o.text}</p>` : ''}${o.points ? `<ul>${o.points.map((p) => `<li>${p}</li>`).join('')}</ul>` : ''}</div>`;
  return `
<h1>Résumé</h1>
<p class="answer">Two versions of the same background. Pick the one closest to the role.</p>
<ul class="plain files">
  ${site.resumes.map((r) => `<li><a class="button" href="${r.url}">${r.label} (PDF)</a> <span>${r.note}</span></li>`).join('\n  ')}
</ul>
<section id="work"><h2>Work &amp; Leadership</h2>
  ${work.map((w) => `<div class="item item--dated"><p class="fine">${w.date}</p><p>${w.text}</p></div>`).join('\n  ')}
</section>
<section id="education"><h2>Education</h2>
  ${education.map(item).join('\n  ')}
</section>
<section id="awards"><h2>Awards &amp; Accomplishments</h2>
  ${awards.map(item).join('\n  ')}
</section>
<section id="skills"><h2>Skills</h2>
  <p>${skillsIntro}</p>
  <dl class="skills">${skills.map((s) => `<div><dt>${s.title}</dt><dd>${s.items.join(', ')}</dd></div>`).join('\n  ')}</dl>
</section>`;
}

export function aboutPage(c) {
  return `
<h1>About</h1>
<div class="about">
  ${image(c, { src: 'assets/img/about.jpg', alt: 'Faycal Kilali', lazy: false })}
  <div>
  <p class="answer">Come get to know me!</p>
  ${about.map((p) => `<p>${p}</p>`).join('\n  ')}
  </div>
</div>`;
}

export function missingPage(u) {
  return `
<h1>Page not found</h1>
<p>The address may have changed. Everything is listed under <a href="${u('projects/')}">Projects</a> and <a href="${u('math/')}">Math proofs</a>, or you can <a href="${u('search/')}">search</a>.</p>`;
}
