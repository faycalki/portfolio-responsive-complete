// The search page. The query and the filter live in the address, so a search can be shared.
import { SearchIndex, tokens } from './search-core.js';

const form = document.querySelector('[data-search]');
const input = form.elements.q;
const list = document.querySelector('[data-results]');
const status = document.querySelector('[data-status]');
const hint = document.querySelector('[data-hint]');
const base = new URL(form.dataset.root, location.href);
const names = { project: 'Project', proof: 'Math proof', figure: 'Figure', repository: 'Repository' };

let index = null;
const loading = fetch(form.dataset.index).then((r) => {
  if (!r.ok) throw new Error(String(r.status));
  return r.json();
}).then((data) => { index = new SearchIndex(data.docs); });

const kind = () => form.elements.kind.value;
const make = (tag, props = {}, ...children) => {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...children);
  return e;
};

// --- Passages, taken from the page itself so that formulas are typeset -----

const pages = new Map();
function passage(url, id) {
  if (!pages.has(url)) {
    pages.set(url, fetch(new URL(url, base)).then((r) => r.text()).then((t) => new DOMParser().parseFromString(t, 'text/html')));
  }
  return pages.get(url).then((doc) => doc.getElementById(id));
}

function underline(node, words) {
  const wanted = new Set(words);
  for (const math of node.querySelectorAll('.katex')) {
    const tex = math.querySelector('annotation')?.textContent ?? '';
    if (tokens(tex).some((t) => wanted.has(t) && (t.length > 1 || /\D/.test(t)) && !/^[a-z]$/.test(t))) math.classList.add('hit-math');
  }
  const walk = document.createTreeWalker(node, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (n.parentElement.closest('.katex') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  });
  const texts = [];
  while (walk.nextNode()) texts.push(walk.currentNode);
  // "For all" and "for every" are one token, so they are looked for as phrases.
  const phrase = [wanted.has('∀') && 'for (?:all|every|each|any)', wanted.has('∃') && 'there (?:must )?exists?'].filter(Boolean).join('|');
  const finder = new RegExp(`${phrase ? `\\b(?:${phrase})\\b|` : ''}[\\p{L}\\p{N}]+`, 'giu');
  for (const text of texts) {
    const s = text.nodeValue;
    const out = document.createDocumentFragment();
    let last = 0;
    for (const m of s.matchAll(finder)) {
      if (!tokens(m[0]).some((t) => wanted.has(t))) continue;
      out.append(s.slice(last, m.index), make('mark', { textContent: m[0] }));
      last = m.index + m[0].length;
    }
    if (last) { out.append(s.slice(last)); text.replaceWith(out); }
  }
}

async function addContext(li, hit) {
  const { doc, part, matched } = hit;
  if (!part || (doc.kind !== 'proof' && doc.kind !== 'project')) return;
  try {
    const source = await passage(doc.url, part.id);
    if (!source) return;
    const box = make('div', { className: 'context' });
    let latex = '';
    if (doc.kind === 'proof') {
      // The argument itself, then the note and the definitions beside it.
      const blocks = [...source.querySelectorAll('.own > p, .margin p')].filter((p) => !p.classList.contains('cut'));
      const wanted = new Set(matched);
      const value = (b) => {
        const copy = b.cloneNode(true);
        const tex = [...copy.querySelectorAll('annotation')].map((a) => a.textContent).join(' ');
        copy.querySelectorAll('.katex').forEach((k) => k.remove());
        return new Set(tokens(`${copy.textContent} ${tex}`).filter((t) => wanted.has(t))).size;
      };
      const best = blocks.reduce((a, b) => (value(b) > value(a) ? b : a), blocks[0]).cloneNode(true);
      box.append(best);
      latex = (await passage(doc.url, `tex-${part.id.replace('step-', '')}`))?.textContent ?? '';
    } else {
      let next = source.nextElementSibling;
      while (next && next.tagName !== 'P' && next.tagName !== 'H2') next = next.nextElementSibling;
      if (next?.tagName !== 'P') return;
      box.append(next.cloneNode(true));
      box.querySelectorAll('a').forEach((a) => a.replaceWith(...a.childNodes));
    }
    box.querySelectorAll('[id]').forEach((e) => e.removeAttribute('id'));
    underline(box, matched);
    const label = `${doc.kind === 'proof' ? `In step ${part.id.replace('step-', '')}` : 'Under'}: ${part.title}`;
    li.append(make('p', { className: 'fine', textContent: label }), box);
    if (latex) {
      const button = make('button', { type: 'button', className: 'copy', textContent: 'Copy the LaTeX of this step' });
      button.dataset.copy = latex;
      li.append(button);
    }
  } catch { /* the result still links to the page */ }
}

// --- Results ---------------------------------------------------------------

const link = (hit) => {
  const { doc, part } = hit;
  if (doc.kind === 'repository') return doc.url;
  const url = new URL(doc.url, base);
  if (doc.kind === 'proof') url.searchParams.set('from', 'search');
  if (part) url.hash = part.id;
  return url.href;
};

let run = 0;
async function search({ restore = false } = {}) {
  const query = input.value.trim();
  const mine = run += 1;
  hint.hidden = Boolean(query);
  if (!query) { list.replaceChildren(); status.textContent = ''; return; }
  if (!index) {
    status.textContent = 'Loading…';
    try { await loading; } catch {
      status.textContent = 'The search data did not load. Please reload the page, or browse the lists of projects and proofs.';
      return;
    }
    if (mine !== run) return;
  }
  const hits = index.search(query, { kind: kind() });
  const contexts = [];
  const nodes = hits.map((hit, i) => {
    const a = make('a', { href: link(hit), textContent: hit.doc.title });
    a.dataset.hit = hit.doc.id;
    const li = make('li', {}, make('h2', {}, a), make('p', { className: 'fine', textContent: `${names[hit.doc.kind]}. ${hit.doc.summary}` }));
    // Passages for the first results only, to keep the page light.
    if (i < 6) contexts.push(addContext(li, hit));
    return li;
  });
  list.replaceChildren(...nodes);
  if (!hits.length) status.textContent = `Nothing found for “${query}”${kind() ? ' with this filter' : ''}. Try fewer words, or a topic such as remainders.`;
  else status.textContent = `${hits.length} ${hits.length === 1 ? 'result' : 'results'}`;
  await Promise.all(contexts);
  if (mine === run && restore) goBack();
}

const address = () => {
  const p = new URLSearchParams();
  if (input.value.trim()) p.set('q', input.value.trim());
  if (kind()) p.set('kind', kind());
  const text = p.toString();
  return `${location.pathname}${text ? `?${text}` : ''}`;
};

// --- Coming back: same query, same filter, same place ----------------------

history.scrollRestoration = 'manual';
const remember = (key, value) => { try { sessionStorage.setItem(`search:${key}`, value); } catch { /* storage is blocked */ } };
list.addEventListener('click', (event) => {
  const a = event.target.closest('a[data-hit]');
  if (!a) return;
  remember('address', new URL(address(), location.href).href);
  remember('place', JSON.stringify({ address: address(), hit: a.dataset.hit, top: a.getBoundingClientRect().top }));
});
function goBack() {
  try {
    const place = JSON.parse(sessionStorage.getItem('search:place'));
    if (place?.address !== address()) return;
    const a = [...list.querySelectorAll('a[data-hit]')].find((x) => x.dataset.hit === place.hit);
    if (!a) return;
    scrollBy({ top: a.getBoundingClientRect().top - place.top, behavior: 'instant' });
    a.focus({ preventScroll: true });
  } catch { /* storage is blocked or empty */ }
}

function read(restore) {
  const p = new URLSearchParams(location.search);
  input.value = p.get('q') ?? '';
  const wanted = p.get('kind') ?? '';
  form.elements.kind.value = [...form.elements.kind].some((r) => r.value === wanted) ? wanted : '';
  search({ restore });
}

let timer = 0;
input.addEventListener('input', () => {
  clearTimeout(timer);
  timer = setTimeout(() => { history.replaceState(null, '', address()); search(); }, 180);
});
form.addEventListener('change', (e) => { if (e.target.name === 'kind') { history.replaceState(null, '', address()); search(); } });
form.addEventListener('submit', (e) => { e.preventDefault(); clearTimeout(timer); history.replaceState(null, '', address()); search(); });
addEventListener('popstate', () => read(true));
const arrived = performance.getEntriesByType('navigation')[0]?.type === 'back_forward' || document.referrer.startsWith(new URL('math/', base).href);
read(arrived);
if (!input.value) input.focus({ preventScroll: true });
