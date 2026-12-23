// Checks that every published step is word for word what an original .tex file says.
//
//   node check-source.mjs path/to/original.tex [more.tex ...]
//
// The originals are not in this repository, so this runs on the author's computer.
// Spaces and line breaks are ignored. Corrections marked with "%% fix" are listed.
import fs from 'node:fs';
import { loadProofs } from './lib/math.mjs';

const files = process.argv.slice(2);
if (!files.length) {
  console.error('Give at least one original .tex file.');
  process.exit(2);
}
const squash = (s) => s.replace(/\s+/g, ' ').trim();
const originals = files.map((f) => squash(fs.readFileSync(f, 'utf8')));

let missing = 0;
let parts = 0;
for (const entry of loadProofs()) {
  for (const step of entry.steps) {
    for (const part of step.source) {
      parts += 1;
      if (!originals.some((o) => o.includes(squash(part)))) {
        missing += 1;
        console.log(`NOT FOUND  ${entry.id}, step ${step.n}: ${squash(part).slice(0, 90)}`);
      }
    }
  }
  for (const f of entry.fixes) console.log(`corrected  ${entry.id}, step ${f.step}: "${f.from}" is shown as "${f.to}"`);
}
console.log(`${parts - missing} of ${parts} passages match the originals.`);
process.exit(missing ? 1 : 0);
