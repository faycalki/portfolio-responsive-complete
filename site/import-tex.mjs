// Prepares drafts from LaTeX notes. Run: npm run import -- path/to/main.tex
// Drafts go to site/drafts/, which git ignores. See site/README.md for the next steps.
import fs from 'node:fs';
import path from 'node:path';
import { draft, readNotes, report } from './lib/import.mjs';

const main = process.argv[2];
if (!main) { console.error('Give the main .tex file.'); process.exit(2); }
const out = path.resolve(process.argv[3] || new URL('./drafts/', import.meta.url).pathname, path.basename(main, '.tex'));
fs.mkdirSync(out, { recursive: true });
const notes = readNotes(main);
for (const e of notes.entries) fs.writeFileSync(path.join(out, `${e.id}.tex`), draft(e, notes));
fs.writeFileSync(path.join(out, 'report.md'), report(notes, main));
console.log(`${notes.entries.length} drafts and report.md in ${out}`);
if (notes.missing.length) console.log(`${notes.missing.length} included files are missing.`);
