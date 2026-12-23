import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { describe, knows, models, shot, working } from '../../assets/js/shot-model.js';

// Recorded by running the original Python functions. See checks/verify_python.py.
const python = JSON.parse(fs.readFileSync(new URL('../content/verified/shot.json', import.meta.url), 'utf8'));

test('uses the fitted numbers and scores printed in the write-up for all three models', () => {
  assert.deepEqual(Object.keys(models), ['distance', 'angle', 'both']);
  for (const [id, m] of Object.entries(models)) {
    const weights = [m.perFoot, m.perDegree].filter((w) => w !== 0);
    assert.deepEqual({ bias: m.intercept, weights, auc: m.auc }, python.models[id], id);
  }
  assert.equal(models.distance.perDegree, 0);
  assert.equal(models.angle.perFoot, 0);
});

test(`gives the same distance, angle and chances as the Python code for ${python.cases.length} shots`, () => {
  assert.ok(python.cases.length >= 64);
  const near = (a, b, what) => assert.ok(Math.abs(a - b) < 1e-9, what);
  for (const { x, y, distance, angle, chance } of python.cases) {
    for (const [id, m] of Object.entries(models)) {
      const got = shot(x, y, m);
      near(got.distance, distance, `distance at ${x}, ${y}`);
      near(got.angle, angle, `angle at ${x}, ${y}`);
      near(got.chance, chance[id], `${id} chance at ${x}, ${y}`);
    }
    near(shot(x, y).chance, chance.both, 'both inputs unless another model is given');
  }
});

test('the single-input models ignore the other input and never mention it', () => {
  const { distance, angle } = models;
  assert.equal(describe(shot(69, 0, distance)).chance, describe(shot(89 - 12, 16, distance)).chance);   // both 20 ft
  assert.equal(shot(79, 0, angle).chance, shot(39, 0, angle).chance);
  assert.equal(describe(shot(70, 10, distance)).where, '21 ft from the net');
  assert.equal(describe(shot(70, 10, angle)).where, '28° from straight on');
  assert.match(working(shot(70, 10, distance)), /^−1\.255 − 0\.0327 × 21\.5 ft = −1\.96\. /);
  assert.match(working(shot(70, 10, angle)), /^−1\.944 − 0\.0099 × 27\.8° = −2\.22\. /);
});

test('stays between 0 and about 30%, and falls with distance and angle', () => {
  assert.equal(describe(shot(88, 0)).chance, '30%');
  for (let x = 40; x < 88; x += 1) assert.ok(shot(x, 0).chance < shot(x + 1, 0).chance);
  for (let y = 0; y < 36; y += 1) assert.ok(shot(69, y).chance > shot(69, y + 1).chance);
  assert.equal(shot(69, 12).chance, shot(69, -12).chance);
});

test('the home page shows the estimate, the sum and the score of the model chosen at the start', () => {
  const first = shot(70, 10);
  const { chance, where } = describe(first);
  const html = fs.readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
  assert.ok(html.includes(`data-chance>${chance}<`) && html.includes(`data-where>${where}<`));
  assert.ok(html.includes(working(first)), 'the sum');
  assert.ok(html.includes(knows(models.both)), 'what the model knows');
  assert.match(html, /value="10" data-side/);
  assert.match(html, /value="19" data-out/);
  assert.match(html, /value="both" checked/);
  for (const [id, m] of Object.entries(models)) {
    assert.ok(html.includes(`value="${id}"`), id);
    const row = html.split('<li class="bars__row">').find((r) => r.startsWith(`<span>${m.name}<span data-for-model="${id}"`));
    assert.ok(row.includes(`<b>${m.auc}</b>`), `${id} in the scores`);
  }
});
