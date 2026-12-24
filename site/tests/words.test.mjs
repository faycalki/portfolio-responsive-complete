import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { unshown } from '../../assets/js/word-agent.js';
import { words } from '../../assets/js/word-list.js';
import { best, opener, play, rows, verdict } from '../../assets/js/word-solver.js';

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
});

test('a game that is not shown shares its hidden guess with every other such game', () => {
  // The rude words are guessed in no game that the page plays.
  const hidden = new Set([...unshown].flatMap((i) => play(words[i]).map((t) => t.guess)));
  const played = new Set(words.filter((w, i) => !unshown.has(i)).flatMap((w) => play(w).map((t) => t.guess)));
  assert.equal(unshown.size, 33);
  for (const i of unshown) assert.ok(play(words[i]).some((t) => hidden.has(t.guess) && !played.has(t.guess)), `place ${i}`);
});

test('the home page and the case study show the recorded results', () => {
  const home = read('index.html');
  const turns = play('spike');
  assert.ok(home.includes(verdict(turns)));
  assert.ok(home.includes(rows(turns)));
  const { solver, random } = python;
  for (const text of [solver.mean.toFixed(2), random.mean.toFixed(2), `${((1 - solver.within_6) * 100).toFixed(1)}%`, solver.games.toLocaleString('en')]) assert.ok(home.includes(text), text);
  assert.ok(read('work/word-solver/index.html').includes(`${(solver.within_6 * 100).toFixed(1)}%`));
  const most = Math.max(...Object.keys(solver.by_guesses));
  assert.equal(solver.by_guesses[most], 1);
  assert.equal(play('wines').length, most, '“wines” is its hardest word');
  assert.equal(Math.log2(words.length).toFixed(2), '11.67');
});
