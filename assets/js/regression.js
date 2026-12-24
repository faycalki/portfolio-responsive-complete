// The regression demo: change the data or the model, and see both fits and their errors.
import { closedForm, gradientDescent, makeData, meanSquaredError, predict, seeded, truth } from './regression-model.js';

const COUNTS = [10, 15, 25, 50, 100, 250];
const LAMBDAS = [0, 0.01, 0.1, 1, 10];
const STEPS = [0, 1, 2, 3, 5, 10, 20, 50, 100, 200, 500, 1000];
const NEW_POINTS = 500;

// The settings of the five experiments in the original program.
export const experiments = [
  { noise: 2.5, count: 25, degree: 1, lambda: 0 },
  { noise: 5, count: 25, degree: 1, lambda: 0 },
  { noise: 2.5, count: 250, degree: 1, lambda: 0 },
  { noise: 2.5, count: 10, degree: 4, lambda: 0 },
  { noise: 2.5, count: 10, degree: 4, lambda: 0.1 },
];
export const opening = { ...experiments[3], steps: 1000, seed: 20 };

const LOW = -30;
const HIGH = 60;
const number = (n) => (n < 1000 ? n.toFixed(2) : Math.round(n).toLocaleString('en'));

export function fit({ noise, count, degree, lambda, steps, seed }) {
  const random = seeded(seed);
  const seen = makeData(random, noise, count);
  const fresh = makeData(random, noise, NEW_POINTS);
  const start = [0.02 * random() - 0.01, 0.02 * random() - 0.01];
  const learned = gradientDescent(seen, start, steps, lambda).at(-1);
  const solved = closedForm(seen, degree, lambda);
  const errors = (w) => [meanSquaredError(w, seen), meanSquaredError(w, fresh)];
  return { seen, learned, solved, errors: { learned: errors(learned), solved: errors(solved), truth: errors(truth) } };
}

export function chart({ seen, learned, solved }, width = 640) {
  const height = Math.round(Math.max(300, width * 0.66));
  const [left, right, top, bottom] = [40, width - 14, 12, height - 30];
  const x = (v) => (left + (v / 10) * (right - left)).toFixed(1);
  const y = (v) => (bottom - ((v - LOW) / (HIGH - LOW)) * (bottom - top)).toFixed(1);
  // Far outside the chart a curve only has to leave in the right direction.
  const line = (w) => `M${Array.from({ length: 101 }, (_, i) => `${x(i / 10)} ${y(Math.max(-500, Math.min(500, predict(w, i / 10))))}`).join('L')}`;
  const across = [0, 2, 4, 6, 8, 10].map((v) => `<text x="${x(v)}" y="${bottom + 20}" text-anchor="middle">${v}</text>`).join('');
  const up = [-20, 0, 20, 40, 60].map((v) => `<path class="grid" d="M${left} ${y(v)}H${right}"/><text x="${left - 8}" y="${Number(y(v)) + 5}" text-anchor="end">${String(v).replace('-', '−')}</text>`).join('');
  const dots = seen.x.map((v, i) => `<circle class="dot" cx="${x(v)}" cy="${y(seen.y[i])}" r="${seen.x.length > 100 ? 3 : 5}"/>`).join('');
  return `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="The points, the true line and the two fitted models. The table lists their errors.">`
    + `${up}${across}<clipPath id="fit-clip"><path d="M${left} ${top}H${right}V${bottom}H${left}z"/></clipPath>`
    + `<g clip-path="url(#fit-clip)">${dots}<path class="line line--true" d="${line(truth)}"/><path class="line line--solved" d="${line(solved)}"/><path class="line line--learned" d="${line(learned)}"/></g></svg>`;
}

const name = (degree) => (degree === 1 ? 'Line, solved exactly' : `Degree ${degree} polynomial, solved exactly`);

export function table({ errors }, { degree }) {
  const row = (title, [seen, fresh]) => `<tr><th scope="row">${title}</th><td class="num">${number(seen)}</td><td class="num">${number(fresh)}</td></tr>`;
  return row('Line, learned step by step', errors.learned) + row(name(degree), errors.solved) + row('The true line', errors.truth);
}

export function verdict({ errors: { learned, solved } }, { degree, steps }) {
  if (steps < 200) return 'The learned line is still on its way.';
  if (degree > 1 && solved[0] < learned[0] && solved[1] > learned[1] * 1.1) return 'The polynomial is closer to these points, but worse on new ones. It fits the noise.';
  if (solved[1] > learned[1] * 1.1) return 'The exact solution is worse on new points here.';
  if (learned[1] > solved[1] * 1.1) return 'The learned line is worse on new points here.';
  return 'Both models do about equally well on new points.';
}

function start(figure) {
  const find = (key) => figure.querySelector(`[data-${key}]`);
  const inputs = Object.fromEntries(['noise', 'count', 'degree', 'lambda', 'steps'].map((key) => [key, find(key)]));
  const box = find('chart');
  const buttons = [...figure.querySelectorAll('[data-experiment]')];
  const state = { ...opening };
  let result;

  const paint = () => { box.innerHTML = chart(result, Math.max(280, Math.round(box.clientWidth))); };
  const show = (key, value, text) => { inputs[key].value = value; inputs[key].setAttribute('aria-valuetext', text); find(`${key}-out`).textContent = text; };

  function draw() {
    result = fit(state);
    show('noise', state.noise, state.noise.toFixed(1));
    show('count', COUNTS.indexOf(state.count), String(state.count));
    show('degree', state.degree, String(state.degree));
    show('lambda', LAMBDAS.indexOf(state.lambda), String(state.lambda));
    show('steps', STEPS.indexOf(state.steps), state.steps.toLocaleString('en'));
    find('solved-name').textContent = name(state.degree);
    find('rows').innerHTML = table(result, state);
    const words = verdict(result, state);
    if (find('verdict').textContent !== words) find('verdict').textContent = words;
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(Object.entries(experiments[i]).every(([key, value]) => state[key] === value))));
    paint();
  }

  const read = { noise: Number, count: (i) => COUNTS[i], degree: Number, lambda: (i) => LAMBDAS[i], steps: (i) => STEPS[i] };
  for (const [key, input] of Object.entries(inputs)) input.addEventListener('input', () => { state[key] = read[key](input.value); draw(); });
  buttons.forEach((button, i) => button.addEventListener('click', () => { Object.assign(state, experiments[i], { steps: 1000 }); draw(); }));
  find('again').addEventListener('click', () => { state.seed = Math.floor(Math.random() * 1e9); draw(); });
  draw();
  let width = box.clientWidth;
  new ResizeObserver(() => { if (box.clientWidth !== width) { width = box.clientWidth; paint(); } }).observe(box);
}

if (typeof document !== 'undefined') document.querySelectorAll('[data-regression]').forEach(start);
