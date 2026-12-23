import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import * as m from '../../assets/js/play-model.js';

const page = (id) => fs.readFileSync(new URL(`../../math/${id}/index.html`, import.meta.url), 'utf8');

test('card shuffle: eight cards take three shuffles, and the page lists each of them', () => {
  assert.deepEqual(m.shuffle(m.deck(8)), [1, 5, 2, 6, 3, 7, 4, 8]);
  assert.deepEqual([8, 52].map(m.shufflesNeeded), [3, 8]);
  // The shortest repeat is the order of 2 modulo n − 1.
  for (let n = 4; n <= 60; n += 2) {
    let order = 1;
    for (let v = 2 % (n - 1); v !== 1; v = (v * 2) % (n - 1)) order += 1;
    assert.equal(m.shufflesNeeded(n), order, `${n} cards`);
  }
  const cells = [...page('card-shuffle').matchAll(/<td class="num">(\d)<\/td>/g)].map(([, v]) => v).join('');
  assert.equal(cells, '12345678' + '15263748' + '13572468' + '12345678');
});

test('sliding puzzle: half of all positions can be reached, exactly those that pass the test', () => {
  const seen = new Set([m.solved.join('')]);
  let edge = [m.solved];
  while (edge.length) {
    const next = [];
    for (const board of edge) {
      for (let cell = 0; cell < 9; cell += 1) {
        const moved = m.slide(board, cell);
        if (!moved || seen.has(moved.join(''))) continue;
        assert.ok(m.passesTest(moved));
        seen.add(moved.join(''));
        next.push(moved);
      }
    }
    edge = next;
  }
  assert.equal(seen.size, 181440);
  assert.deepEqual(m.targets.map((t) => seen.has(t.board.join(''))), [false, true, true]);
  assert.deepEqual(m.targets.map((t) => m.passesTest(t.board)), [false, true, true]);
});

test('sliding puzzle: the moves on the page lead to the second and third position', () => {
  const routes = [...page('sliding-puzzle').matchAll(/data-solve="(\d+)"/g)].map(([, r]) => r);
  assert.deepEqual(routes.map((r) => r.length), [21, 24]);
  routes.forEach((r, i) => {
    const end = [...r].reduce((board, cell) => m.slide(board, Number(cell)), m.solved);
    assert.deepEqual(end, m.targets[i + 1].board);
  });
});

test('sliding puzzle: agrees with my program from 2021 on 200 positions', () => {
  // Recorded by running the original Python. See checks/verify_python.py.
  const { cases } = JSON.parse(fs.readFileSync(new URL('../content/verified/puzzle.json', import.meta.url), 'utf8'));
  assert.equal(cases.length, 200);
  for (const { board, reachable } of cases) assert.equal(m.passesTest([...board].map(Number)), reachable, board);
});

test('tangent lines: each one touches the curve once and goes through the point', () => {
  assert.equal(m.tangentText(7, 8).lines, 'y = 4x − 20 and y = −2x + 22');
  for (let p = 0; p <= 14; p += 0.5) {
    for (let q = 0; q <= 40; q += 0.5) {
      const lines = m.tangents(p, q);
      const gap = m.curve(p) - q;
      assert.equal(lines.length, gap > 1e-9 ? 2 : gap < -1e-9 ? 0 : 1, `(${p}, ${q})`);
      for (const { slope, constant, x, y } of lines) {
        assert.ok(Math.abs(slope * p + constant - q) < 1e-6);
        assert.ok(Math.abs(slope * x + constant - y) < 1e-6);
        assert.ok(m.curve(x + 1) > slope * (x + 1) + constant && m.curve(x - 1) > slope * (x - 1) + constant);
      }
    }
  }
});

test('circle: the formula agrees with a count of the drawing, and no two crossings coincide', () => {
  assert.deepEqual([3, 4, 5, 6, 7].map((n) => m.counts(n).regions), [4, 8, 16, 31, 57]);
  for (let n = 2; n <= 8; n += 1) {
    const found = m.crossings(n);
    const k = m.counts(n);
    assert.equal(found.length, k.crossings);
    // Euler: regions = edges − corners + 1, counting the arcs of the circle.
    assert.equal(k.regions, (n + k.lines + 2 * k.crossings) - (n + k.crossings) + 1);
    found.forEach((a, i) => found.slice(i + 1).forEach((b) => assert.ok(Math.hypot(a.x - b.x, a.y - b.y) > 0.05, `${n} points`)));
  }
});

test('salamanders: from the start no chain of meetings makes all 30 red', () => {
  const pairs = [[0, 1], [0, 2], [1, 2], [0, 0], [1, 1], [2, 2]];
  const seen = new Set([m.start.join()]);
  const queue = [m.start];
  while (queue.length) {
    const island = queue.pop();
    assert.deepEqual(island.map((v) => v % 3).sort(), [0, 1, 2]);
    assert.equal(island.reduce((a, b) => a + b), 30);
    for (const pair of pairs) {
      const next = m.meet(island, ...pair);
      if (next && !seen.has(next.join())) { seen.add(next.join()); queue.push(next); }
    }
  }
  assert.ok(!seen.has('30,0,0') && seen.size > 100);
});

test('the numbers in the notes on the new proofs are right', () => {
  const power = (b, e, n) => { let r = 1n; for (let i = 0n; i < e; i += 1n) r = (r * b) % n; return r; };
  assert.equal(power(7n, 137n, 11n), 6n);
  assert.equal(power(7n, 5n, 11n), 10n);
  assert.deepEqual([23n, 930n, 228n, 632n].map((c) => power(c, 81n, 1081n)), [161n, 925n, 30n, 815n]);
  assert.deepEqual([161n, 925n, 30n, 815n].map((x) => power(x, 25n, 1081n)), [23n, 930n, 228n, 632n]);
  assert.equal('161925030815'.match(/../g).map((d) => String.fromCharCode(64 + Number(d))).join(''), 'PSYCHO');
  assert.deepEqual([power(2n, 18n, 1387n), power(2n, 1386n, 1387n), power(2n, 693n, 1387n), 19n * 73n], [1n, 1n, 512n, 1387n]);
  assert.ok(Math.abs(Math.cos(Math.atan(11 / 2) / 3) - 2 / Math.sqrt(5)) < 1e-12);
  const [a, b] = [Math.atan(-3 + Math.SQRT2), Math.atan(-3 - Math.SQRT2)];
  assert.ok(Math.abs(Math.sin(a + b) - Math.cos(a + b)) < 1e-12);
  assert.ok(page('fibonacci-fraction').includes('>90</td>') && page('fibonacci-fraction').includes('>144</td>'));
});
