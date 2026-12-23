// The data the search page loads. Everything in it is already on a public page.
import { areas } from '../content/projects.mjs';
import { strip } from './html.mjs';

// The headings of a project page, each with the text below it.
function sections(html) {
  const main = html.slice(html.indexOf('<main'), html.indexOf('</main>'));
  const out = [];
  const re = /<h2 id="([^"]+)">([\s\S]*?)<\/h2>([\s\S]*?)(?=<h2 id="|<\/article>)/g;
  for (const m of main.matchAll(re)) {
    out.push({ id: m[1], title: strip(m[2]), text: strip(m[3]) });
  }
  return out;
}

const plain = (tex) => tex.replace(/\\\(|\\\)/g, ' ').replace(/\s+/g, ' ').trim();

export function buildIndex({ projects, proofs, repos, notes, figures, pages }) {
  const html = Object.fromEntries(pages.map((p) => [p.url, p.html]));
  const docs = [];
  for (const p of projects) {
    const url = `projects/${p.id}/`;
    docs.push({
      id: p.id,
      kind: 'project',
      url,
      title: p.headline || p.title,
      summary: p.summary || [].concat(p.existing)[0],
      fields: {
        title: `${p.title} ${p.headline || ''}`,
        summary: `${p.summary || ''} ${p.result || ''} ${[].concat(p.existing || []).join(' ')}`,
        topics: `${p.topics.join(', ')}, ${areas[p.area]}`,
        tools: p.tools.join(', '),
        keywords: (p.keywords || []).join(', '),
      },
      parts: sections(html[url]),
    });
  }
  for (const e of proofs) {
    docs.push({
      id: e.id,
      kind: 'proof',
      url: `math/${e.id}/`,
      title: e.question,
      summary: plain(e.answer),
      fields: {
        title: e.title,
        question: e.question,
        summary: `${plain(e.answer)} ${plain(e.statement)}`,
        exercise: `${e.exercise} ${e.source || 'Liebeck'}`,
        topics: e.topics.join(', '),
        techniques: e.techniques.join(', '),
        keywords: `${e.keywords.join(', ')}, ${e.kind}`,
      },
      parts: e.steps.map((s) => ({
        id: `step-${s.n}`,
        title: s.title,
        text: plain([...s.shown, s.note, ...s.defs.map((d) => `${d.term} ${d.text}`)].join(' ')),
      })),
    });
  }
  const seen = new Set();
  for (const f of figures) {
    // The home page repeats figures from project pages.
    if (f.page === '' || seen.has(f.caption)) continue;
    seen.add(f.caption);
    docs.push({
      id: `${f.page}#${f.id}`,
      kind: 'figure',
      url: `${f.page}#${f.id}`,
      title: f.caption.split(/(?<=[.?])\s/)[0].replace(/\.$/, ''),
      summary: f.caption,
      fields: { caption: `${f.caption} ${f.alt}` },
    });
  }
  for (const r of repos) {
    const n = notes[r.name] || {};
    docs.push({
      id: `repo:${r.name}`,
      kind: 'repository',
      url: r.url,
      title: r.name,
      summary: n.about || r.description || '',
      fields: {
        title: r.name.replace(/[-_]/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2'),
        summary: `${n.about || ''} ${r.description || ''}`,
        tools: r.language || '',
        keywords: (n.labels || []).concat(r.fork ? 'fork' : []).join(', '),
      },
    });
  }
  return { docs };
}
