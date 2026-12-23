// Counts how often the right entry comes first, and in the first three.
import fs from 'node:fs';
import { SearchIndex, titleOnly } from '../../assets/js/search-core.js';

const read = (p) => JSON.parse(fs.readFileSync(new URL(p, import.meta.url), 'utf8'));
const { docs } = read('../../assets/data/search.json');
export const queries = read('./search-queries.json');
export const index = new SearchIndex(docs);

export function evaluate(set, run) {
  const misses = [];
  let first = 0;
  let three = 0;
  for (const { q, ok } of set) {
    const got = run(q).slice(0, 3).map((h) => h.doc.id);
    if (ok.includes(got[0])) first += 1;
    if (got.some((id) => ok.includes(id))) three += 1; else misses.push({ q, ok, got });
  }
  return { first, three, of: set.length, misses };
}

export const full = (q) => index.search(q);
export const baseline = (q) => titleOnly(docs, q);

if (process.argv[1] === new URL(import.meta.url).pathname) {
  const only = process.argv[2];
  for (const name of only ? [only] : ['dev', 'held_out']) {
    for (const [label, run] of [['title words only', baseline], ['this search', full]]) {
      const r = evaluate(queries[name], run);
      console.log(`${name.padEnd(9)} ${label.padEnd(17)} first ${r.first}/${r.of}   first three ${r.three}/${r.of}`);
      if (run === full) for (const m of r.misses) console.log(`   missed: ${m.q}  got ${m.got.join(', ') || 'nothing'}`);
    }
  }
}
