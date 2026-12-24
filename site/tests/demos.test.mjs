import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { alarm, chance, variables } from '../../assets/js/bayes-model.js';
import { percent, sentence, states, steps } from '../../assets/js/bayes.js';
import { patterns } from '../../assets/js/fractal-model.js';
import { hint, languages, plain, reveal, right, words } from '../../assets/js/guess-model.js';
import { fields, objects } from '../../assets/js/guess.js';
import { photos } from '../../assets/js/photos.js';
import { calculatePosition, sentences } from '../../assets/js/position.js';
import { closedForm, gradientDescent, meanSquaredError, predict } from '../../assets/js/regression-model.js';
import { chart, experiments, fit, opening, table, verdict } from '../../assets/js/regression.js';
import { drawing, list } from '../../assets/js/scanner.js';

// Recorded by running the original Python and Java. See checks/verify_demos.py.
const read = (p) => fs.readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const original = JSON.parse(read('site/content/verified/demos.json'));
const near = (a, b, most, message) => assert.ok(Math.abs(a - b) <= most, `${message}: ${a} and ${b}`);

test('regression: gradient descent and the closed form give the same curves and errors as the PyTorch code', () => {
  for (const c of original.regression) {
    const what = `degree ${c.degree}, λ ${c.lambda}, ${c.x.length} points`;
    const learned = gradientDescent(c, c.start, 1000, c.lambda).at(-1);
    const solved = closedForm(c, c.degree, c.lambda);
    c.learned.forEach((y, x) => near(predict(learned, x), y, 1e-9, `${what}, learned`));
    c.solved.forEach((y, x) => near(predict(solved, x), y, 1e-5, `${what}, solved`));
    near(meanSquaredError(learned, c), c.errors[0], 1e-9, what);
    near(meanSquaredError(solved, c), c.errors[1], 1e-7, what);
  }
});

test('regression: the page says what the experiments show', () => {
  const page = read('demos/regression/index.html');
  const first = fit(opening);
  for (const part of [chart(first), table(first, opening), verdict(first, opening)]) assert.ok(page.includes(part));
  const seeds = Array.from({ length: 400 }, (_, seed) => seed);
  const errors = (setting) => seeds.map((seed) => fit({ ...opening, ...setting, seed }).errors.solved[1]);
  const median = (list) => [...list].sort((a, b) => a - b)[200].toFixed(1);
  const [four, five] = [errors(experiments[3]), errors(experiments[4])];
  assert.ok(page.includes(`error on new points from ${median(four)} to ${median(five)}. The best line gets ${median(errors({ degree: 1 }))}.`));
  const line = seeds.map((seed) => fit({ ...opening, seed }).errors.learned[1]);
  assert.ok(four.filter((e, i) => e > line[i]).length > 380, 'the polynomial almost always does worse on new points');
  for (const degree of [1, 6]) for (const seed of [1, 2, 3]) assert.ok(fit({ ...experiments[2], steps: 1000, degree, seed }).errors.solved[1] < 8);
});

test(`Bayesian network: the same chances as the NumPy code for all ${Object.keys(original.bayes).length} combinations`, () => {
  assert.equal(Object.keys(original.bayes).length, 3 ** 5);
  for (const [key, expected] of Object.entries(original.bayes)) {
    const known = new Map([...key].flatMap((c, v) => (c === '?' ? [] : [[v, Number(c)]])));
    states(known).forEach((p, v) => near(p, expected[v], 1e-12, `${variables[v]} given ${key}`));
  }
  const both = chance(0, new Map([[3, 1], [4, 1]]));
  assert.equal(both.toFixed(3), '0.284', 'the answer in the textbook');
});

test('Bayesian network: the page shows the right numbers', () => {
  const page = read('demos/bayesian-network/index.html');
  const john = new Map([[3, 1]]);
  const now = (...known) => percent(chance(0, new Map(known)));
  assert.ok(page.includes(sentence(john)) && page.includes(steps(john)));
  assert.ok(page.includes(`raises the chance from ${now()} to only ${now([3, 1])}`));
  assert.ok(page.includes(`With both calls it is ${now([3, 1], [4, 1])}`));
  assert.ok(page.includes(`falls back to ${now([1, 1], [3, 1], [4, 1])}`));
  assert.deepEqual(alarm.flat().map((p) => `${+(100 * p).toFixed(1)}%`).filter((p) => !page.includes(p)), []);
});

test('room scanner: the same sentences as the Python program, once it gets the box', () => {
  for (const [id, { passed_on: expected, published }] of Object.entries(original.scanner.rooms)) {
    const { scanner: { found }, width, height } = photos[id];
    assert.equal(`Summary of inferences: ${sentences(found, width, height).map((s) => `${s.text} `).join('')}`, expected);
    assert.ok(!/right|front|center|bottom/.test(published), 'as published, everything is at the top left');
  }
  for (const [centre, phrase] of Object.entries(original.scanner.edges)) {
    const [x, y] = centre.split(',').map(Number);
    assert.equal(calculatePosition([x - 60, y - 45, x + 60, y + 45], 1200, 900), phrase, centre);
  }
  const page = read('demos/room-scanner/index.html');
  assert.ok(page.includes(list('bedroom')) && page.includes(drawing('bedroom')));
});

test('guessing game: the same hints as the Python game, and answers that a learner may give', () => {
  for (const { word, revealed, shown } of original.game) assert.equal(hint(word, new Set(revealed)), shown);
  assert.equal(hint('micro-ondes', new Set([0])), 'm _ _ _ _ - _ _ _ _ _');
  assert.deepEqual([...reveal('lit', new Set([0, 1]))], [0, 1, 2]);
  assert.equal(reveal('lit', new Set([0, 1, 2])).size, 3);
  assert.equal(plain(' Le Canapé '), 'canape');
  assert.ok(right('evier', words.sink.fr) && right('das Sofa', words.couch.de) && right('plante en pot', words['potted plant'].fr));
  assert.ok(!right('chat', words.dog.fr) && !right('', words.dog.fr));
  for (const [id, photo] of Object.entries(photos)) {
    if (!photo.game) continue;
    for (const { name } of objects(id)) for (const language of Object.keys(languages)) assert.ok(words[name]?.[language]?.length, `${name} in ${language}`);
  }
  assert.ok(read('demos/guess-the-object/index.html').includes(fields('corner', 'fr')));
});

test('fractals: every shape of the Java program', () => {
  for (const [name, { count, sums, every, shapes }] of Object.entries(original.fractals)) {
    const drawn = patterns[name](300, 200, 100).flat().map((shape) => shape.map((v) => Math.round(v * 1e6) / 1e6 + 0));
    drawn.sort((a, b) => { const i = a.findIndex((v, k) => v !== b[k]); return i < 0 ? 0 : a[i] - b[i]; });
    assert.equal(drawn.length, count, name);
    sums.forEach((sum, k) => near(drawn.reduce((total, shape) => total + shape[k], 0), sum, 0.5, `${name}, sum ${k}`));
    // Rounding can swap two neighbours in the order, so each recorded shape is looked up near its place.
    shapes.forEach((shape, i) => assert.ok(drawn.slice(Math.max(0, i * every - 3), i * every + 4).some((d) => d.every((v, k) => Math.abs(v - shape[k]) < 2e-6)), `${name}, shape ${i * every}`));
  }
  assert.ok(read('demos/fractals/index.html').includes(`${original.fractals.tree.count.toLocaleString('en')} lines`));
});

test('photos: every one names its author, source and licence, and its boxes lie inside it', () => {
  for (const [id, { file, alt, width, height, author, source, scanner, game }] of Object.entries(photos)) {
    assert.ok(fs.existsSync(new URL(`../../assets/img/demos/${file}`, import.meta.url)), id);
    assert.ok(alt && author && source.startsWith('https://www.flickr.com/photos/'), id);
    for (const { box: [l, t, r, b] } of [...(scanner?.found ?? []), ...(game?.found ?? [])]) assert.ok(l >= 0 && t >= 0 && r <= width && b <= height && l < r && t < b, id);
  }
});
