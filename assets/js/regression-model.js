// From MultivariateRegression/src/multivariate_linear_regression.py, written again in JavaScript.
// site/tests/demos.test.mjs compares it with the original PyTorch code.
const powers = (x, degree) => Array.from({ length: degree + 1 }, (_, k) => x ** k);

export const predict = (w, x) => w.reduceRight((sum, weight) => sum * x + weight, 0);

export const meanSquaredError = (w, { x, y }) => x.reduce((sum, value, i) => sum + (y[i] - predict(w, value)) ** 2, 0) / x.length;

// The function behind the data. It and the data maker are Dr. Michael Cormier's.
export const truth = [-6, 4.2];

export function makeData(random, noise, count) {
  const points = Array.from({ length: count }, () => {
    const x = 10 * random();
    const normal = Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());
    return [x, predict(truth, x) + noise * normal];
  }).sort((a, b) => a[0] - b[0]);
  return { x: points.map((p) => p[0]), y: points.map((p) => p[1]) };
}

// w = (XᵀX + λI)⁻¹ Xᵀy. Column k is divided by 10ᵏ while solving, so that the powers of x up to 10
// stay near 1, and the weights are scaled back at the end. The solution is the same.
export function closedForm({ x, y }, degree, lambda) {
  const n = degree + 1;
  const scale = Array.from({ length: n }, (_, k) => 10 ** -k);
  const m = scale.map((s) => [...scale.map(() => 0), 0, s]);
  x.forEach((value, i) => {
    const row = powers(value, degree).map((p, k) => p * scale[k]);
    for (let r = 0; r < n; r += 1) {
      for (let c = 0; c < n; c += 1) m[r][c] += row[r] * row[c];
      m[r][n] += row[r] * y[i];
    }
  });
  for (let k = 0; k < n; k += 1) m[k][k] += lambda * scale[k] ** 2;
  for (let k = 0; k < n; k += 1) { // Gaussian elimination, largest pivot first
    const best = m.reduce((top, row, r) => (r >= k && Math.abs(row[k]) > Math.abs(m[top][k]) ? r : top), k);
    [m[k], m[best]] = [m[best], m[k]];
    for (let r = 0; r < n; r += 1) {
      if (r === k) continue;
      const f = m[r][k] / m[k][k];
      for (let c = k; c <= n; c += 1) m[r][c] -= f * m[k][c];
    }
  }
  return m.map((row, k) => (row[n] / row[k]) * scale[k]);
}

// Fits a line by gradient descent on the mean squared error plus λ‖w‖². As in the original,
// it starts near zero and takes steps of 0.01. Returns the weights after every step.
export function gradientDescent({ x, y }, start, steps, lambda, rate = 0.01) {
  const history = [start];
  let w = start;
  for (let step = 0; step < steps; step += 1) {
    const slope = w.map((weight) => 2 * lambda * weight);
    x.forEach((value, i) => {
      const error = (2 * (predict(w, value) - y[i])) / x.length;
      powers(value, w.length - 1).forEach((p, k) => { slope[k] += error * p; });
    });
    w = w.map((weight, k) => weight - rate * slope[k]);
    history.push(w);
  }
  return history;
}

// The same numbers every time for one seed (the mulberry32 generator).
export function seeded(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
