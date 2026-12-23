import assert from 'node:assert/strict';
import test from 'node:test';
import { draft, readNotes, report } from '../lib/import.mjs';

const main = new URL('./fixtures/notes/main.tex', import.meta.url).pathname;
const notes = readNotes(main);
const has = (e, text) => e.flags.some((f) => f.includes(text));

test('follows \\input, \\include and \\import, and lists what is missing', () => {
  assert.deepEqual(notes.files.sort(), ['chapters/figures.tex', 'chapters/parity.tex', 'helpers/commands.tex', 'main.tex']);
  assert.deepEqual(notes.missing, [{ file: 'helpers/missing-preamble.tex', where: { file: 'main.tex', line: 4 } }]);
});

test('one entry for a proof written twice, with both places', () => {
  assert.equal(notes.entries.length, 3);
  const sum = notes.entries[0];
  assert.equal(sum.title, 'Sum of two even numbers');
  assert.deepEqual(sum.places, [{ file: 'chapters/parity.tex', line: 4 }, { file: 'chapters/figures.tex', line: 5 }]);
});

test('takes the statement from around or before the argument', () => {
  assert.match(notes.entries[1].statement, /square of an even number/);
  assert.equal(notes.entries[1].kind, 'worked exercise');
  assert.match(notes.entries[0].statement, /a \+ b/);
});

test('flags unresolved references, missing figures, other authors, unfinished work and dates', () => {
  assert.ok(has(notes.entries[1], 'prop:nowhere'));
  assert.ok(!has(notes.entries[1], 'prop:sum"'));
  assert.ok(has(notes.entries[2], 'images/gone.png'));
  assert.ok(!has(notes.entries[2], 'images/there.png'));
  assert.ok(has(notes.entries[2], 'someone else'));
  assert.ok(has(notes.entries[2], 'unfinished'));
  assert.ok(notes.flags.some((f) => f.type === 'date'));
  assert.ok(notes.flags.some((f) => f.what.includes('never closed')));
});

test('a draft keeps the original text, lists the commands it needs and cannot be built by accident', () => {
  const text = draft(notes.entries[0], notes);
  assert.ok(text.includes('Write \\(a = 2k\\) and \\(b = 2m\\). Then \\(a + b = 2(k + m)\\).'));
  assert.ok(text.includes('\\newcommand{\\Even}{2\\mathbb{Z}}'));
  assert.ok(!text.includes('\\unused'));
  assert.ok(text.startsWith('% DRAFT, not published'));
  assert.match(report(notes, main), /helpers\/missing-preamble\.tex, needed at main\.tex:4/);
});

test('IDs do not change when the notes are read again', () => {
  assert.deepEqual(readNotes(main).entries.map((e) => e.id), notes.entries.map((e) => e.id));
  assert.equal(new Set(notes.entries.map((e) => e.id)).size, notes.entries.length);
});
