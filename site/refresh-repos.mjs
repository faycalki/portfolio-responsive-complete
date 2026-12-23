// Updates data/repos.json from GitHub. Run: npm run refresh, then npm run build
// A failed request changes nothing, so an outage never empties the list.
import fs from 'node:fs';
import { hide } from './content/repos.mjs';
import { refresh } from './lib/repos.mjs';

const file = new URL('../data/repos.json', import.meta.url);
const previous = JSON.parse(fs.readFileSync(file, 'utf8'));
const result = await refresh(previous, { user: 'faycalki', hide, token: process.env.GITHUB_TOKEN, api: process.env.GITHUB_API_URL || undefined });
if (result.updated) {
  fs.writeFileSync(file, `${JSON.stringify(result.data, null, 1)}\n`);
  console.log(`Saved ${result.data.repos.length} public repositories. ${result.gone} no longer listed.`);
} else {
  console.warn(`Kept the list from ${previous.fetched_at}. ${result.reason}`);
}
