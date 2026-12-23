// The body of each math page.
import { esc } from './html.mjs';
import { blocks, inline, renderStep } from './tex.mjs';
import { boundedFigure, fermatFigure, fibonacciFigure, subsetSumFigure, twoColourFigure } from './figures.mjs';
import { circleFigure, puzzleFigure, salamanderFigure, shuffleFigure, tangentFigure } from './play.mjs';

const select = (name, label, options) => `<label>${label} <select name="${name}"><option value="">All</option>${options.map(([v, t]) => `<option value="${esc(v)}">${esc(t)}</option>`).join('')}</select></label>`;

const uniq = (xs) => [...new Set(xs)].sort((a, b) => a.localeCompare(b));

const searchForm = (c, { label, placeholder }) => `<form class="find" action="${c.u('math/search/')}" role="search">
    <label for="q">${label}</label>
    <div><input id="q" type="search" name="q" placeholder="${esc(placeholder)}" autocomplete="off" autocapitalize="off" spellcheck="false"><button type="submit">Search</button></div>
  </form>`;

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
  const project = e.project && projects[e.project];
  const rel = related[e.id];
  const i = proofs.indexOf(e);
  const next = proofs[(i + 1) % proofs.length];
  const step = (s) => {
    const n = `<span class="n">${s.n}</span>`;
    return `<section class="step${s.decisive ? ' step--decisive' : ''}" id="step-${s.n}" aria-labelledby="t-${s.n}">
      <span class="gutter" aria-hidden="true">${n}</span>
      <div class="step__text">
        <h2 class="step__title" id="t-${s.n}"><span class="visually-hidden">Step ${s.n}: </span>${esc(s.title)}${s.decisive ? ' <span class="flag">Decisive step</span>' : ''}</h2>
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
  <div class="crumbs"><a href="${c.u('math/')}">All math proofs</a> <a href="${c.u('math/search/')}" data-back hidden>Back to the search results</a></div>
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
    ${project ? `<p>Connected project: <a href="${project.href}">${esc(project.title)}</a></p>` : ''}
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
  ${searchForm(c, { label: 'Search the proofs', placeholder: 'For example: \\forall, remainder, 561' })}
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

export function searchPage(c) {
  return `
<p class="crumbs"><a href="${c.u('math/')}">All math proofs</a></p>
<h1>Search the proofs</h1>
<form class="find" role="search" data-search data-index="${c.u('assets/data/proofs.json')}" data-root="${c.u('')}">
  <label for="q">Words, a question, an exercise number or pasted LaTeX</label>
  <div><input id="q" type="search" name="q" autocomplete="off" autocapitalize="off" spellcheck="false"><button type="submit">Search</button></div>
</form>
<p class="fine" data-hint>Try <a href="?q=%5Cforall">\\forall</a>, <a href="?q=pigeonhole">pigeonhole</a>, <a href="?q=remainder">remainder</a> or <a href="?q=Chapter+14+Exercise+3">Chapter 14 Exercise 3</a>.</p>
<p data-status aria-live="polite"></p>
<ol class="results" data-results></ol>
<noscript><p>Search needs JavaScript. You can browse <a href="${c.u('math/')}">all math proofs</a> without it.</p></noscript>`;
}
