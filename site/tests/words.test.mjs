import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { words } from '../../assets/js/word-list.js';
import { best, opener, play, verdict } from '../../assets/js/word-solver.js';

// Recorded by running the original Python program. See checks/verify_python.py.
const read = (p) => fs.readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const python = JSON.parse(read('site/content/verified/words.json'));

test(`needs as many guesses as the Python program for all ${words.length} words`, () => {
  assert.equal(words.length, python.words);
  assert.equal(new Set(words).size, words.length);
  const different = words.filter((w, i) => play(w).length !== parseInt(python.needed[i], 16));
  assert.deepEqual(different, []);
});

test(`makes the same guesses, with the same clues and gains, in ${Object.keys(python.games).length} recorded games`, () => {
  for (const [word, game] of Object.entries(python.games)) {
    assert.deepEqual(play(word).map((t) => `${t.guess} ${t.clue} ${t.before} ${t.left} ${t.bits.toFixed(4)}`), game, word);
  }
});

test('the fixed first guess is the one with the highest gain', () => {
  const { guess, bits } = best(words);
  assert.equal(guess, opener.guess);
  assert.ok(Math.abs(bits - opener.bits) < 1e-6);
  assert.equal(Object.keys(python.openers)[0], guess);
});

test('the pages show the recorded results', () => {
  const page = read('projects/wordle-solver/index.html');
  const { solver, random } = python;
  for (const text of [`${solver.mean.toFixed(2)} guesses on average over all ${solver.games.toLocaleString('en')} words`, `${(solver.within_6 * 100).toFixed(1)}% of them within six`, `${((1 - solver.within_6) * 100).toFixed(1)}% of the words unsolved`, `instead of ${((1 - random.within_6) * 100).toFixed(1)}%`]) assert.ok(page.includes(text), text);
  const most = Math.max(...Object.keys(solver.by_guesses));
  assert.equal(solver.by_guesses[most], 1);
  assert.equal(play('wines').length, most);
  for (const p of ['index.html', 'projects/wordle-solver/index.html']) assert.ok(read(p).includes(verdict(play('spike'))), p);
});
