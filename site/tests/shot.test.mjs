import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { describe, model, shot, working } from '../../assets/js/shot-model.js';

// Recorded by running the original Python functions. See checks/verify_python.py.
const python = JSON.parse(fs.readFileSync(new URL('../content/verified/shot.json', import.meta.url), 'utf8'));

test(`gives the same distance, angle and chance as the Python code for ${python.cases.length} shots`, () => {
  assert.ok(python.cases.length >= 64);
  assert.deepEqual([[model.intercept], [model.perFoot, model.perDegree]], [python.bias, python.weights]);
  for (const { x, y, ...wanted } of python.cases) {
    const got = shot(x, y);
    for (const key of ['distance', 'angle', 'chance']) assert.ok(Math.abs(got[key] - wanted[key]) < 1e-9, `${key} at ${x}, ${y}`);
  }
});

test('stays between 0 and about 30%, and falls with distance and angle', () => {
  assert.equal(describe(shot(88, 0)).chance, '30%');
  for (let x = 40; x < 88; x += 1) assert.ok(shot(x, 0).chance < shot(x + 1, 0).chance);
  for (let y = 0; y < 36; y += 1) assert.ok(shot(69, y).chance > shot(69, y + 1).chance);
  assert.equal(shot(69, 12).chance, shot(69, -12).chance);
});

test('the home page shows the estimate and the sum for the first shot', () => {
  const first = shot(70, 10);
  const { chance, where } = describe(first);
  const html = fs.readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
  assert.ok(html.includes(`data-chance>${chance}<`) && html.includes(`data-where>${where}<`));
  assert.ok(html.includes(working(first)), 'the sum');
  assert.match(html, /value="10" data-side/);
  assert.match(html, /value="19" data-out/);
});
