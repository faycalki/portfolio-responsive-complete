// Turns the small part of LaTeX used in the notes into HTML, with KaTeX for the formulas.
// Anything it does not know is an error, so nothing is dropped without notice.
import katex from 'katex';
import { esc } from './html.mjs';

const macros = {
  '\\abs': '\\left|#1\\right|',
};

export function formula(tex, { display = false, trust = false } = {}) {
  return katex.renderToString(tex.trim(), {
    displayMode: display,
    throwOnError: true,
    strict: (code) => (code === 'htmlExtension' && trust ? 'ignore' : code === 'unicodeTextInMathMode' ? 'ignore' : 'error'),
    trust,
    macros: { ...macros },
    output: 'htmlAndMathml',
  });
}

const typography = (s) => esc(s)
  .replace(/``/g, '“').replace(/''/g, '”')
  .replace(/(^|[\s(])&quot;/g, '$1“').replace(/&quot;/g, '”')
  .replace(/(\w)'(\w)/g, '$1’$2').replace(/(\w)'/g, '$1’')
  .replace(/---/g, '—').replace(/--/g, '–')
  .replace(/~/g, '\u00a0');

// Plain text with \( ... \), \emph{...}, \textbf{...} and \Autoref{...}.
export function inline(tex, refs = {}) {
  let out = '';
  let rest = tex;
  const rules = [
    // Punctuation stays with its formula. A long formula must still be able to break.
    [/^\\\((.+?)\\\)([.,;:)]?)/s, (m) => {
      if (!m[2]) return formula(m[1]);
      return m[1].length < 24 ? `<span class="nb">${formula(m[1])}${esc(m[2])}</span>` : `${formula(m[1])}\u2060${esc(m[2])}`;
    }],
    [/^\\emph\{([^{}]*)\}/, (m) => `<em>${inline(m[1], refs)}</em>`],
    [/^\\textbf\{([^{}]*)\}/, (m) => `<strong>${inline(m[1], refs)}</strong>`],
    [/^\\Autoref\{([^{}]*)\}/, (m) => {
      if (!refs[m[1]]) throw new Error(`No text for reference ${m[1]}`);
      return esc(refs[m[1]]);
    }],
    [/^\\([%&#_$])/, (m) => esc(m[1])],
    [/^[^\\]+/, (m) => typography(m[0])],
  ];
  while (rest) {
    const hit = rules.map(([re, to]) => [re.exec(rest), to]).find(([m]) => m);
    if (!hit) throw new Error(`Unknown LaTeX: ${rest.slice(0, 60)}`);
    out += hit[1](hit[0]);
    rest = rest.slice(hit[0][0].length);
  }
  return out;
}

// Paragraphs and align* blocks. Display formulas stay inside their paragraph, as in the notes.
export function blocks(tex, refs = {}) {
  return tex.trim().split(/\n\s*\n/).map((para) => {
    const parts = para.trim().split(/(\\begin\{align\*\}[\s\S]*?\\end\{align\*\})/);
    const html = parts.map((part) => {
      if (part.startsWith('\\begin{align*}')) {
        // A trailing line break leaves an empty last row in KaTeX.
        const body = part.replace(/\\\\\s*\\end\{align\*\}/, '\n\\end{align*}');
        return `<span class="display">${formula(body, { display: true })}</span>`;
      }
      return inline(part.replace(/\s+/g, ' '), refs);
    }).join('');
    return html.trim() ? `<p>${html.trim()}</p>` : '';
  }).join('\n');
}

// --- Entry files -----------------------------------------------------------

const CUT = '\u0000cut\u0000';

export function parseEntry(source, id) {
  const entry = { id, steps: [], refs: {}, fixes: [] };
  let target = null;      // where plain lines go
  const push = (line) => { if (target) target.lines.push(line); else if (line.trim()) throw new Error(`${id}: text before the first section: ${line}`); };
  let step = null;

  for (const line of source.split('\n')) {
    const m = /^%% ?(.*)$/.exec(line);
    if (!m) { push(line); continue; }
    const [, directive] = m;
    if (directive === 'statement') { entry.statement = { lines: [] }; target = entry.statement; continue; }
    if (directive === 'note') { step.note = { lines: [] }; target = step.note; continue; }
    if (directive === 'cut') { step.body.lines.push(CUT); target = step.body; continue; }
    const kv = /^([a-z]+): (.*)$/.exec(directive);
    if (!kv) throw new Error(`${id}: cannot read "${line}"`);
    const [, key, value] = kv;
    if (key === 'step') {
      const [title, flag] = value.split('|').map((s) => s.trim());
      if (flag && flag !== 'decisive') throw new Error(`${id}: unknown flag ${flag}`);
      step = { title, decisive: flag === 'decisive', body: { lines: [] }, defs: [] };
      entry.steps.push(step);
      target = step.body;
    } else if (key === 'define') {
      const def = { term: value, lines: [] };
      step.defs.push(def);
      target = def;
    } else if (key === 'fix') {
      const [from, to] = value.split(' -> ');
      if (to === undefined) throw new Error(`${id}: a fix needs "old -> new"`);
      entry.fixes.push({ from, to, step: entry.steps.length });
    } else if (key === 'ref') {
      const [label, text] = value.split('|').map((s) => s.trim());
      entry.refs[label] = text;
    } else if (!entry.steps.length) {
      entry[key] = value.trim();
    } else {
      throw new Error(`${id}: unknown directive "${key}"`);
    }
  }

  for (const key of ['title', 'question', 'answer', 'kind', 'claim', 'topics', 'techniques', 'exercise', 'keywords']) {
    if (!entry[key]) throw new Error(`${id}: missing "${key}"`);
  }
  if (entry.steps.filter((s) => s.decisive).length !== 1) throw new Error(`${id}: mark exactly one decisive step`);

  const text = (o) => o.lines.join('\n').replace(/^\n+|\s+$/g, '');
  entry.statement = text(entry.statement);
  entry.steps = entry.steps.map((s, i) => {
    const source = text(s.body);
    let shown = source;
    for (const f of entry.fixes.filter((x) => x.step === i + 1)) {
      if (shown.split(f.from).length !== 2) throw new Error(`${id}: fix "${f.from}" should match once in step ${i + 1}`);
      shown = shown.replace(f.from, () => f.to);
    }
    return {
      n: i + 1,
      title: s.title,
      decisive: s.decisive,
      source: source.split(CUT).map((p) => p.replace(/^\n+|\s+$/g, '')).filter(Boolean),
      shown: shown.split(CUT).map((p) => p.trim()),
      note: s.note ? text(s.note) : '',
      defs: s.defs.map((d) => ({ term: d.term, text: text(d) })),
    };
  });
  return entry;
}

const cutMark = '<p class="cut"><abbr title="Part of the notes is left out here">[…]</abbr></p>';

export function renderStep(step, refs) {
  return step.shown.map((part) => (part ? blocks(part, refs) : ''))
    .reduce((html, part, i) => (i ? `${html}\n${cutMark}\n${part}` : part), '');
}
