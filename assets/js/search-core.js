// Search used by the page and by the tests. No dependencies.
//
// Mathematical notation is reduced to plain tokens first, so that "for all", the symbol
// and \forall find the same passages. "For all" and "there exists" stay different tokens.

const FORALL = '∀';
const EXISTS = '∃';

// Order matters: longer forms first. Each pattern is replaced by its token.
const aliases = [
  // The symbols also get a token of their own, so that passages using them come first.
  [/\\forall\b|∀(?! symforall)/g, `${FORALL} symforall`],
  [/\\exists\b|∃(?! symexists)/g, `${EXISTS} symexists`],
  [/\bfor (?:all|every|each|any)\b/g, FORALL],
  [/\bthere (?:must )?exists?\b/g, EXISTS],
  [/\\leftrightarrow\b|\\iff\b|⇔|↔|\bif and only if\b|\biff\b|\bexactly when\b/g, 'iff'],
  [/\\rightarrow\b|\\implies\b|⇒|→|\bimplies\b/g, 'implies'],
  [/\\equiv\b|≡|\bcongruent(?: to)?\b|\bcongruences?\b/g, 'congruent'],
  [/\\p?mod\b|\bmodulo\b|\bmod\b|\bmodulus\b/g, 'mod'],
  [/\\geq?\b|≥|\bat least\b|\bgreater than or equal(?: to)?\b/g, 'geq'],
  [/\\leq?\b|≤|\bat most\b|\bless than or equal(?: to)?\b/g, 'leq'],
  [/\\neq?\b|≠|\bnot equal(?: to)?\b/g, 'neq'],
  [/\\sqrt\b|√|\bsquare roots?\b|\bsqrt\b/g, 'sqrt'],
  [/\\sum\b|∑|Σ/g, 'sum'],
  [/\\mathbb\{z\}|ℤ|\bintegers?\b/g, 'integer'],
  [/\\mathbb\{r\}|ℝ|\breal numbers?\b/g, 'real'],
  [/\\mathbb\{n\}|ℕ|\bnatural numbers?\b/g, 'natural'],
  [/\\vert\b|\\mid\b|∣|\bdivides\b|\bdivisible(?: by)?\b|\bdivisors?\b/g, 'divides'],
  [/\\in\b|∈/g, ' '],
  [/\bhighest common factor\b|\bgreatest common divisor\b|\bgcd\b/g, 'hcf'],
  [/\\alpha\b|α/g, 'alpha'],
  [/\\beta\b|β/g, 'beta'],
  [/\\binom\b|\\choose\b/g, 'choose'],
  [/\bresume\b/g, 'résumé'],
  [/\bpolynomials?\b/g, 'polynomial'],
  [/\boverfit(?:s|ting|ted)?\b/g, 'overfit'],
];

const stop = new Set(('a an the of to in is are was were be been that this these those it its and or as by on at from with into '
  + 'how what why which who whom when where can could do does did i you my your me we our they he she his her them '
  + 'show find give tell about have has had not no so than then there will would should s t').split(' '));

const dropped = /\\(?:begin|end)\{[^}]*\}|\\(?:overline|frac|cdot|cdots|dots|left|right|lbrace|rbrace|text|emph|mathbb|enspace|ast|abs|autoref|,|;|!|quad)\b/g;

export function stem(w) {
  if (w.length < 4 || /[^a-z]/.test(w)) return w;
  if (w.endsWith('ies') && w.length > 4) return `${w.slice(0, -3)}y`;
  if (w.endsWith('sses')) return w.slice(0, -2);
  if (/(?:x|ch|sh)es$/.test(w)) return w.slice(0, -2);
  let x = w;
  if (x.endsWith('s') && !/(?:ss|us|is)$/.test(x)) x = x.slice(0, -1);
  if (x.endsWith('ing') && x.length > 5) x = x.slice(0, -3);
  else if (x.endsWith('ed') && x.length > 4) x = x.slice(0, -2);
  if (/([bdgmnprt])\1$/.test(x) && x !== w) x = x.slice(0, -1);
  if (x.endsWith('e') && x.length > 4) x = x.slice(0, -1);
  return x;
}

export function tokens(text) {
  let s = ` ${String(text).toLowerCase()} `;
  s = s.replace(/[’‘]/g, "'");
  for (const [re, to] of aliases) s = s.replace(re, ` ${to} `);
  s = s.replace(dropped, ' ').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const out = s.match(/[∀∃]|[a-z]+|\d+/g) || [];
  return out.map(stem);
}

const weights = {
  title: 6, question: 4, exercise: 5, keywords: 4, topics: 3, techniques: 3, tools: 4, caption: 3, summary: 2.5, text: 1,
};

const near = (a, b) => {           // one insertion, deletion, substitution or swap
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i += 1;
  if (a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i)) return true;
  return a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2);
};

const stopped = new Set([...stop].map(stem));
const isSymbol = (w) => w.startsWith('symforall') || w.startsWith('symexist');

export class SearchIndex {
  constructor(docs) {
    this.docs = docs;
    this.df = new Map();
    this.items = docs.map((doc) => {
      const fields = {};
      const all = new Set();
      for (const [name, value] of Object.entries(doc.fields)) {
        const t = tokens(value);
        const count = new Map();
        for (const w of t) { count.set(w, (count.get(w) || 0) + 1); all.add(w); }
        fields[name] = { count, length: t.length, line: ` ${t.join(' ')} ` };
      }
      const parts = (doc.parts || []).map((p) => {
        const t = tokens(`${p.title} ${p.text}`);
        for (const w of t) all.add(w);
        return { ...p, set: new Set(t), line: ` ${t.join(' ')} ` };
      });
      if (parts.length) {
        const t = parts.flatMap((p) => p.line.trim().split(' '));
        const count = new Map();
        for (const w of t) count.set(w, (count.get(w) || 0) + 1);
        fields.text = { count, length: t.length, line: ` ${t.join(' ')} ` };
      }
      for (const w of all) this.df.set(w, (this.df.get(w) || 0) + 1);
      return { doc, fields, parts, all };
    });
    this.vocabulary = [...this.df.keys()];
    const lengths = this.items.map((x) => x.fields.text?.length || 0);
    this.average = lengths.reduce((a, b) => a + b, 0) / Math.max(1, lengths.filter(Boolean).length);
  }

  // Words of the index that a query word may stand for, with how much each counts.
  expand(word) {
    if (this.df.has(word)) {
      const extra = word.length > 3 && /^[a-z]+$/.test(word)
        ? this.vocabulary.filter((v) => v !== word && v.startsWith(word)).map((v) => [v, 0.5]) : [];
      // A word that one entry spells its own way may be a slip there too.
      const usual = this.df.get(word) === 1 && word.length > 5 && /^[a-z]+$/.test(word)
        ? this.vocabulary.filter((v) => /^[a-z]+$/.test(v) && this.df.get(v) > 2 && !v.startsWith(word) && near(v, word)).map((v) => [v, 0.5]) : [];
      return [[word, 1], ...extra.slice(0, 20), ...usual];
    }
    if (!/^[a-z]{3,}$/.test(word)) return [];
    const starts = this.vocabulary.filter((v) => v.startsWith(word)).map((v) => [v, 0.6]);
    if (starts.length) return starts.slice(0, 20);
    if (word.length < 5) return [];
    return this.vocabulary.filter((v) => /^[a-z]+$/.test(v) && v.length > 3 && near(v, word)).map((v) => [v, 0.5]);
  }

  search(query, { kind = '', limit = 50 } = {}) {
    let words = tokens(query);
    // A bare symbol or command must be present. "For all" in a sentence only adds to the score.
    const required = [];
    if (/\\forall\b|∀/i.test(query)) required.push(FORALL);
    if (/\\exists\b|∃/i.test(query)) required.push(EXISTS);
    const kept = words.filter((w) => !stopped.has(w) && !(w.length === 1 && /[a-z]/.test(w)));
    if (kept.length) words = kept;
    const unique = [...new Set(words)];
    if (!unique.length) return [];
    const N = this.items.length;
    const idf = (w) => Math.log(1 + (N - (this.df.get(w) || 0) + 0.5) / ((this.df.get(w) || 0) + 0.5));
    const plan = unique.map((w) => {
      const forms = this.expand(w);
      return { word: w, forms, value: forms.length ? Math.max(...forms.map(([f]) => idf(f))) : Math.log(1 + N) };
    });
    // A symbol adds to the score of a passage that uses it, but its absence costs nothing.
    const total = plan.reduce((t, p) => t + (isSymbol(p.word) ? 0 : p.value), 0);
    const pairs = words.slice(1).map((w, i) => ` ${words[i]} ${w} `);

    const hits = [];
    for (const item of this.items) {
      if (kind && item.doc.kind !== kind) continue;
      if (required.some((r) => !item.all.has(r))) continue;
      let score = 0;
      let covered = 0;
      const matched = new Set();
      for (const p of plan) {
        let best = 0;
        let form = '';
        for (const [f, share] of p.forms) {
          if (!item.all.has(f)) continue;
          let tf = 0;
          for (const [name, field] of Object.entries(item.fields)) {
            const n = field.count.get(f);
            if (!n) continue;
            const norm = name === 'text' ? 0.4 + 0.6 * (field.length / this.average) : 1;
            tf += (weights[name] || 1) * (n / (n + norm));
          }
          const s = share * idf(f) * (tf / (tf + 1.2)) * 2.2;
          if (s > best) { best = s; form = f; }
        }
        if (best) { score += best; covered += isSymbol(p.word) ? 0 : p.value; matched.add(form); }
      }
      if (!score) continue;
      score *= (covered / total) ** 1.5;
      for (const [name, field] of Object.entries(item.fields)) {
        for (const pair of pairs) if (field.line.includes(pair)) score += 0.35 * Math.min(4, weights[name] || 1);
      }
      hits.push({ item, score, matched, covered: covered / total });
    }
    hits.sort((a, b) => b.score - a.score || a.item.doc.id.localeCompare(b.item.doc.id));
    const top = hits.length ? hits[0].score : 0;
    return hits.filter((h) => h.score > top * 0.12).slice(0, limit).map(({ item, score, matched, covered }) => {
      // The part that holds most of the matched words, as the place to open.
      let part = null;
      let most = 0;
      for (const p of item.parts) {
        const n = [...matched].reduce((t, w) => t + (p.set.has(w) ? idf(w) : 0), 0)
          + pairs.reduce((t, q) => t + (p.line.includes(q) ? 0.5 : 0), 0);
        if (n > most + 1e-9) { most = n; part = p; }
      }
      return { doc: item.doc, score, covered, part, matched: [...matched] };
    });
  }
}

// The comparison used in the evaluation: a word search in titles alone.
export function titleOnly(docs, query) {
  const words = [...new Set(String(query).toLowerCase().match(/[a-z0-9]+/g) || [])];
  return docs.map((doc) => {
    const t = new Set(doc.title.toLowerCase().match(/[a-z0-9]+/g) || []);
    return { doc, score: words.filter((w) => t.has(w)).length };
  }).filter((x) => x.score).sort((a, b) => b.score - a.score || a.doc.id.localeCompare(b.doc.id));
}
