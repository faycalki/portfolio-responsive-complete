import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { calculatePosition } from '../../assets/js/position.js';

// Recorded by running the original main.py. See checks/verify_python.py.
const python = JSON.parse(fs.readFileSync(new URL('../content/verified/scanner.json', import.meta.url), 'utf8'));

test(`gives the same phrase as the Python function for ${python.cases.length} boxes`, () => {
  assert.ok(python.cases.length >= 81);
  for (const { box, phrase } of python.cases) assert.equal(calculatePosition(box, python.width, python.height), phrase, box.join());
});

test('a centre on a boundary belongs to the middle, and one pixel past it does not', () => {
  const at = (x, y) => calculatePosition([x, y, x, y], 1200, 900);
  assert.equal(at(399, 450), 'to the left of the camera and at the center of the view');
  for (const x of [400, 401, 799, 800]) assert.equal(at(x, 450), 'in front of the camera and at the center of the view');
  assert.equal(at(801, 450), 'to the right of the camera and at the center of the view');
  assert.equal(at(600, 299), 'in front of the camera and towards the top of the view');
  for (const y of [300, 301, 599, 600]) assert.equal(at(600, y), 'in front of the camera and at the center of the view');
  assert.equal(at(600, 601), 'in front of the camera and towards the bottom of the view');
});

test('the size of the box does not change the phrase', () => {
  assert.equal(calculatePosition([590, 440, 610, 460], 1200, 900), calculatePosition([100, 50, 1100, 850], 1200, 900));
});

test('the page describes the fault that the original program shows when it runs', () => {
  const { spoken, rule, sent } = python.program;
  const page = fs.readFileSync(new URL('../../projects/room-scanner/index.html', import.meta.url), 'utf8');
  assert.ok(!sent.includes('bounding_box') && !sent.includes('image_width'));
  assert.match(spoken, /to the left of the camera and towards the top of the view/);
  assert.notEqual(rule, 'to the left of the camera and towards the top of the view');
  assert.ok(page.includes(rule));
  assert.match(page, /id="fault"/);
});
