// Loads the written-up proofs.
import fs from 'node:fs';
import path from 'node:path';
import { list } from './html.mjs';
import { parseEntry } from './tex.mjs';

const dir = new URL('../content/math/', import.meta.url).pathname;

export function loadProofs() {
  const entries = fs.readdirSync(dir).filter((f) => f.endsWith('.tex')).map((f) => {
    const e = parseEntry(fs.readFileSync(path.join(dir, f), 'utf8'), path.basename(f, '.tex'));
    return {
      ...e,
      topics: list(e.topics),
      techniques: list(e.techniques),
      keywords: list(e.keywords),
      year: e.year || '',
      featured: e.featured ? Number(e.featured) : 0,
      decisive: e.steps.findIndex((s) => s.decisive) + 1,
    };
  });
  return entries.sort((a, b) => (a.featured || 99) - (b.featured || 99) || a.title.localeCompare(b.title));
}
