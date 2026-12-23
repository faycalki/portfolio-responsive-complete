import assert from 'node:assert/strict';
import test from 'node:test';
import { SearchIndex, tokens } from '../../assets/js/search-core.js';
import { baseline, evaluate, full, index, queries } from './search-eval.mjs';

const ids = (q, o) => index.search(q, o).map((h) => h.doc.id);
const same = (a, b) => assert.deepEqual(new Set(ids(a)), new Set(ids(b)));

test('“for all”, ∀ and \\forall find the same entries, and so do the forms of “there exists”', () => {
  same('for all', '∀');
  same('∀', '\\forall');
  same('there exists', '∃');
  same('∃', '\\exists');
});

test('∀ and ∃ stay different', () => {
  const small = new SearchIndex([
    { id: 'every', title: 'a', fields: { text: '\\forall x \\in S' } },
    { id: 'some', title: 'b', fields: { text: '\\exists x \\in S' } },
    { id: 'both', title: 'c', fields: { text: 'for every x there exists a y' } },
  ]);
  const got = (q) => small.search(q).map((h) => h.doc.id).sort();
  assert.deepEqual(got('∀'), ['both', 'every']);
  assert.deepEqual(got('\\exists'), ['both', 'some']);
  assert.deepEqual(got('\\forall \\exists'), ['both']);
  assert.notDeepEqual(tokens('∀'), tokens('∃'));
});

test('other notation has aliases too', () => {
  for (const [a, b] of [['gcd', 'highest common factor'], ['\\sqrt', 'square root'], ['\\equiv', 'congruent to'], ['\\geq', 'at least'], ['modulo', '\\mod'], ['integers', '\\mathbb{Z}']]) {
    assert.deepEqual(tokens(a), tokens(b), `${a} and ${b}`);
  }
});

test('finds exercise numbers, pasted LaTeX, topics, tools and captions', () => {
  assert.equal(ids('Chapter 14 Exercise 3')[0], 'fermat-561');
  assert.equal(ids('\\overline{a^{560}} = \\overline{1}')[0], 'fermat-561');
  assert.equal(ids('gradient boosting')[0], 'nhl-expected-goals');
  assert.ok(ids('goal rate by distance', { kind: 'figure' })[0].includes('goal-rate'));
});

test('opens the matching step, and forgives one wrong letter', () => {
  assert.equal(index.search('running totals', { kind: 'proof' })[0].part.id, 'step-2');
  assert.deepEqual(ids('fibonaci').slice(0, 2).sort(), ['binet-formula', 'fibonacci-fraction']);
});

test('filters by kind, and returns nothing for empty or unknown words', () => {
  assert.ok(index.search('python', { kind: 'repository' }).every((h) => h.doc.kind === 'repository'));
  assert.deepEqual(ids(''), []);
  assert.deepEqual(ids('   '), []);
  assert.deepEqual(ids('zzzzqqq'), []);
  for (const q of ['<script>alert(1)</script>', '(((', '\\', '[a-z', '𝔸']) assert.ok(Array.isArray(ids(q)));
});

test('is better than matching title words, on both query sets', () => {
  for (const set of [queries.dev, queries.held_out]) {
    const [mine, plain] = [evaluate(set, full), evaluate(set, baseline)];
    assert.ok(mine.first > plain.first && mine.three > plain.three);
    assert.ok(mine.three / mine.of >= 0.9, JSON.stringify(mine.misses));
  }
});
