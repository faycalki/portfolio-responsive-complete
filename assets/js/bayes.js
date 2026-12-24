// The Bayesian network demo: set what is known, and every other chance is worked out again.
import { chance, variables } from './bayes-model.js';

export const percent = (p) => {
  if (p === 0 || p === 1) return `${100 * p}%`;
  return `${(100 * p).toFixed(p < 0.01 ? 2 : 1)}%`;
};

export const states = (known) => variables.map((_, v) => chance(v, known));

export function sentence(known) {
  if (known.has(0)) return known.get(0) ? 'You already know that there was a burglary.' : 'You already know that there was no burglary.';
  return `Chance of a burglary: ${percent(chance(0, known))}`;
}

// The steps that the code takes to find the chance of a burglary.
export function steps(known) {
  if (known.has(0)) return '<tr><td colspan="3">Nothing to work out.</td></tr>';
  const names = (f) => f.shape.flatMap((n, v) => (n > 1 ? [variables[v].replace(' calls', '')] : [])).join(', ') || 'one number';
  const rows = [];
  chance(0, known, ({ variable, tagged, result }) => {
    rows.push(`<tr><th scope="row">${variables[variable]}</th><td>${tagged.map((f) => `(${names(f)})`).join(' × ')}</td><td>(${names(result)})</td></tr>`);
  });
  return rows.join('');
}

const examples = { none: [], john: [[3, 1]], both: [[3, 1], [4, 1]], quake: [[1, 1], [3, 1], [4, 1]] };

function start(figure) {
  const find = (key) => figure.querySelector(`[data-${key}]`);
  const nodes = [...figure.querySelectorAll('[data-node]')];
  const buttons = [...figure.querySelectorAll('[data-example]')];

  function draw() {
    const known = new Map(nodes.flatMap((node, v) => {
      const { value } = node.querySelector('input:checked');
      return value === '' ? [] : [[v, Number(value)]];
    }));
    states(known).forEach((p, v) => {
      nodes[v].classList.toggle('net--known', known.has(v));
      nodes[v].querySelector('[data-chance]').textContent = percent(p);
      nodes[v].querySelector('i').style.width = `${100 * p}%`;
    });
    find('sentence').textContent = sentence(known);
    find('steps').innerHTML = steps(known);
    buttons.forEach((button) => {
      const example = examples[button.dataset.example];
      button.setAttribute('aria-pressed', String(example.length === known.size && example.every(([v, value]) => known.get(v) === value)));
    });
  }

  figure.addEventListener('change', draw);
  buttons.forEach((button) => button.addEventListener('click', () => {
    const known = new Map(examples[button.dataset.example]);
    nodes.forEach((node, v) => { node.querySelector(`input[value="${known.get(v) ?? ''}"]`).checked = true; });
    draw();
  }));
  draw();
}

if (typeof document !== 'undefined') document.querySelectorAll('[data-net]').forEach(start);
