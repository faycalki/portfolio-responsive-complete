// Reads LaTeX notes and prepares drafts for the math collection. Nothing it writes is
// published: each draft needs a person to check it, restate the question and mark the steps.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { slug } from './html.mjs';

const STATEMENTS = ['exercise', 'proposition', 'theorem', 'lemma', 'corollary', 'definition', 'example', 'question', 'problem'];
const ARGUMENTS = ['proof', 'solution'];
const IMAGES = ['', '.pdf', '.png', '.jpg', '.jpeg', '.svg', '.eps'];

const stripComments = (s) => s.replace(/(^|[^\\])%.*$/gm, '$1');
const squash = (s) => s.replace(/\\label\{[^}]*\}/g, '').replace(/\s+/g, ' ').trim();
const hash = (s) => crypto.createHash('sha256').update(squash(s)).digest('hex').slice(0, 6);

// One long text with every included file in place, and a record of where each line came from.
function gather(file, root, state, from = null) {
  const full = path.resolve(file);
  if (state.stack.includes(full)) {
    state.flags.push({ type: 'loop', where: from, what: `${path.relative(root, full)} includes itself` });
    return '';
  }
  if (!fs.existsSync(full)) {
    state.missing.push({ file: path.relative(root, full), where: from });
    return '';
  }
  state.stack.push(full);
  state.files.add(path.relative(root, full));
  const here = path.dirname(full);
  const out = [];
  stripComments(fs.readFileSync(full, 'utf8')).split('\n').forEach((line, i) => {
    const where = { file: path.relative(root, full), line: i + 1 };
    let rest = line;
    let m;
    const re = /\\(?:(input|include|subfile)\{([^}]+)\}|(import|subimport)\{([^}]*)\}\{([^}]+)\})/;
    while ((m = re.exec(rest))) {
      out.push({ text: rest.slice(0, m.index), where });
      // \input and \include start at the main file, \import at the file that calls it.
      const target = m[1] ? path.join(m[1] === 'subfile' ? here : path.dirname(state.stack[0]), m[2]) : path.join(here, m[4], m[5]);
      const inner = gather(path.extname(target) ? target : `${target}.tex`, root, state, where);
      if (inner) out.push(...inner);
      rest = rest.slice(m.index + m[0].length);
    }
    out.push({ text: rest, where });
  });
  state.stack.pop();
  return out;
}

export function readNotes(main) {
  const root = path.dirname(path.resolve(main));
  const state = { stack: [], files: new Set(), missing: [], flags: [] };
  const lines = gather(main, root, state) || [];
  const text = lines.map((l) => l.text).join('\n');
  const starts = [0];
  for (const l of lines) starts.push(starts.at(-1) + l.text.length + 1);
  const at = (offset) => {
    let lo = 0;
    let hi = lines.length - 1;
    while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (starts[mid] <= offset) lo = mid; else hi = mid - 1; }
    return lines[lo]?.where;
  };

  // Commands defined in the notes. A draft lists the ones it uses.
  const macros = {};
  for (const m of text.matchAll(/\\(?:re)?newcommand\*?\{?(\\[a-zA-Z]+)\}?(?:\[(\d)\])?\s*(\{(?:[^{}]|\{(?:[^{}]|\{[^{}]*\})*\})*\})/g)) {
    macros[m[1]] = { args: Number(m[2] || 0), body: m[3].slice(1, -1) };
  }
  for (const m of text.matchAll(/\\DeclareMathOperator\*?\{(\\[a-zA-Z]+)\}\{([^}]*)\}/g)) macros[m[1]] = { args: 0, body: `\\operatorname{${m[2]}}` };

  const labels = new Set([...text.matchAll(/\\label\{([^}]+)\}/g)].map((m) => m[1]));

  const date = /\\date\{([^}]*)\}/.exec(text)?.[1]?.trim() ?? '';
  const dated = date && !/\\today/.test(date) ? date : '';
  if (!dated) state.flags.push({ type: 'date', what: date ? 'The date is \\today, so the notes carry no reliable date' : 'No date in the notes' });

  // Environments, in reading order.
  const units = [];
  const names = [...STATEMENTS, ...ARGUMENTS].join('|');
  const open = [];
  for (const m of text.matchAll(new RegExp(`\\\\(begin|end)\\{(${names})\\*?\\}(\\[[^\\]]*\\])?`, 'g'))) {
    if (m[1] === 'begin') open.push({ name: m[2], title: (m[3] || '').slice(1, -1), start: m.index + m[0].length, begin: m.index });
    else {
      const k = open.map((o) => o.name).lastIndexOf(m[2]);
      if (k < 0) { state.flags.push({ type: 'environment', where: at(m.index), what: `\\end{${m[2]}} without a beginning` }); continue; }
      const [o] = open.splice(k, 1);
      units.push({ ...o, body: text.slice(o.start, m.index).trim(), where: at(o.begin) });
    }
  }
  for (const o of open) state.flags.push({ type: 'environment', where: at(o.begin), what: `\\begin{${o.name}} is never closed` });
  units.sort((a, b) => a.begin - b.begin);

  const heads = [...text.matchAll(/\\(?:chapter|section|subsection)\*?\{([^}]*)\}/g)].map((m) => ({ at: m.index, title: m[1] }));
  const heading = (offset) => heads.filter((h) => h.at < offset).at(-1)?.title ?? '';

  const works = [];
  units.forEach((u, i) => {
    if (!ARGUMENTS.includes(u.name)) return;
    const inside = units.find((s) => STATEMENTS.includes(s.name) && s.begin < u.begin && s.start + s.body.length > u.begin);
    const before = units.slice(0, i).filter((s) => s.name !== 'definition' && STATEMENTS.includes(s.name)).at(-1);
    const near = inside || (before && heading(before.begin) === heading(u.begin) ? before : null);
    const statement = near ? (inside ? near.body.slice(0, Math.max(0, near.body.indexOf(`\\begin{${u.name}}`))).trim() : near.body) : '';
    const both = `${statement}\n${u.body}`;
    const flags = [];
    if (!statement) flags.push('No statement found before this argument');
    if (!squash(u.body)) flags.push('The argument is empty');
    for (const r of both.matchAll(/\\(?:ref|eqref|Autoref|autoref|cref|Cref)\{([^}]+)\}/g)) if (!labels.has(r[1])) flags.push(`Reference to "${r[1]}" has no label`);
    for (const g of both.matchAll(/\\includegraphics(?:\[(?:[^\]]|\][^{])*\])?\{([^}]+)\}/g)) {
      if (!IMAGES.some((x) => fs.existsSync(path.join(root, g[1] + x)))) flags.push(`Figure "${g[1]}" is missing`);
    }
    if (/\b(?:TODO|FIXME|unfinished|not sure|\?\?)/i.test(both)) flags.push('Marked as unfinished or unsure');
    if (/\b(?:credit|courtesy|proof by|solution by|due to|thanks to|according to)\b/i.test(both)) flags.push('May contain someone else’s work');
    works.push({
      name: u.name,
      kind: { exercise: 'worked exercise', example: 'worked example', definition: 'definition' }[near?.name] ?? 'proof',
      title: near?.title || u.title || '',
      heading: heading(u.begin),
      statement,
      body: u.body,
      where: u.where,
      uses: Object.keys(macros).filter((k) => new RegExp(`${k.replace('\\', '\\\\')}(?![a-zA-Z])`).test(both)),
      flags,
    });
  });

  // The same work written twice becomes one entry that lists both places.
  const entries = new Map();
  for (const w of works) {
    const key = hash(w.body) === hash('') ? `empty-${w.where.file}-${w.where.line}` : hash(w.body);
    if (entries.has(key)) entries.get(key).places.push(w.where);
    else {
      // The ID depends on the statement, so it stays the same when the argument is edited.
      const words = squash(w.title || w.statement || w.heading).replace(/\\[a-zA-Z]+|[^A-Za-z0-9 ]/g, ' ');
      const id = `${slug(words).split('-').slice(0, 6).join('-') || 'untitled'}-${hash(w.statement || w.body)}`;
      entries.set(key, { id, places: [w.where], ...w });
    }
  }
  const seen = new Map();
  for (const e of entries.values()) {
    const n = (seen.get(e.id) || 0) + 1;
    seen.set(e.id, n);
    if (n > 1) { e.flags.push(`Another argument for the same statement as ${e.id}`); e.id = `${e.id}-${n}`; }
  }

  return { entries: [...entries.values()], macros, files: [...state.files], missing: state.missing, flags: state.flags, dated };
}

export function draft(e, notes) {
  const uses = e.uses.map((k) => `%   \\newcommand{${k}}${notes.macros[k].args ? `[${notes.macros[k].args}]` : ''}{${notes.macros[k].body}}`);
  return `% DRAFT, not published. Taken from ${e.places.map((p) => `${p.file}:${p.line}`).join(' and ')}.
% Before moving this file to content/math/, check: is it your own work, is it correct, and
% may the statement be published? Restate a textbook question in new words.
${e.flags.map((f) => `% CHECK: ${f}\n`).join('')}${uses.length ? `% Commands defined in the notes and used here:\n${uses.join('\n')}\n` : ''}%% title: ${e.title || '?'}
%% question: ?
%% answer: ?
%% kind: ${e.kind}
%% claim: ?
%% topics: ?
%% techniques: ?
%% exercise: ${e.heading || '?'}
%% keywords: ?
${notes.dated ? `%% year: ${/\b(?:19|20)\d\d\b/.exec(notes.dated)?.[0] ?? '?'}\n` : ''}%% statement
${e.statement || '?'}
%% step: ? | decisive
${e.body}
`;
}

export function report(notes, main) {
  const line = (f) => `- ${f.where ? `${f.where.file}:${f.where.line}: ` : ''}${f.what}`;
  return `# Import report for ${path.basename(main)}

${notes.entries.length} entries from ${notes.files.length} ${notes.files.length === 1 ? 'file' : 'files'}.

## Missing files

${notes.missing.map((m) => `- ${m.file}${m.where ? `, needed at ${m.where.file}:${m.where.line}` : ''}`).join('\n') || 'None.'}

## Notes as a whole

${notes.flags.map(line).join('\n') || 'Nothing to report.'}

## Entries to check

${notes.entries.filter((e) => e.flags.length).map((e) => `- ${e.id} (${e.places.map((p) => `${p.file}:${p.line}`).join(', ')}): ${e.flags.join('. ')}`).join('\n') || 'None.'}

## Written more than once

${notes.entries.filter((e) => e.places.length > 1).map((e) => `- ${e.id}: ${e.places.map((p) => `${p.file}:${p.line}`).join(', ')}`).join('\n') || 'None.'}
`;
}
