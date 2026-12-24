// Variable elimination, from VariableEliminationAlgorithm/src/BayesNetBackend.py, written again
// in JavaScript. site/tests/demos.test.mjs compares it with the original NumPy code.
//
// A factor is a table with one dimension for each variable. A variable that the factor does not
// depend on has size 1, as in the original, so any two factors can be multiplied entry by entry.
const size = (shape) => shape.reduce((a, b) => a * b, 1);

const factor = (shape, fill) => {
  const data = new Float64Array(size(shape));
  const index = shape.map(() => 0);
  for (let i = 0; i < data.length; i += 1) {
    data[i] = fill(index);
    for (let d = shape.length - 1; d >= 0; d -= 1) {
      index[d] += 1;
      if (index[d] < shape[d]) break;
      index[d] = 0;
    }
  }
  return { shape, data };
};

const at = ({ shape, data }, index) => data[shape.reduce((sum, n, d) => sum * n + (n === 1 ? 0 : index[d]), 0)];

export const restrict = (f, [variable, value]) => factor(f.shape.map((n, d) => (d === variable ? 1 : n)), (index) => at(f, index.map((i, d) => (d === variable ? value : i))));

export const multiply = (a, b) => factor(a.shape.map((n, d) => Math.max(n, b.shape[d])), (index) => at(a, index) * at(b, index));

export const sumOut = (f, variable) => factor(f.shape.map((n, d) => (d === variable ? 1 : n)), (index) => {
  let total = 0;
  for (let value = 0; value < f.shape[variable]; value += 1) total += at(f, index.map((i, d) => (d === variable ? value : i)));
  return total;
});

export const normalize = ({ shape, data }) => {
  const total = data.reduce((a, b) => a + b, 0);
  return { shape, data: data.map((x) => x / total) };
};

// `order` names the variables to remove. The one that is left out is the question.
// `watch` is told about each step, for the page to show.
export function eliminate(factors, order, evidence = [], watch = () => {}) {
  let left = factors.map((f) => evidence.reduce(restrict, f));
  for (const variable of order) {
    const tagged = left.filter((f) => f.shape[variable] > 1);
    if (!tagged.length) continue;
    const result = sumOut(tagged.reduce(multiply), variable);
    watch({ variable, tagged, result });
    left = [...left.filter((f) => !tagged.includes(f)), result];
  }
  return normalize(left.reduce(multiply));
}

// The burglar alarm example from Russell and Norvig's textbook. Index 0 is no and 1 is yes.
export const variables = ['Burglary', 'Earthquake', 'Alarm', 'John calls', 'Mary calls'];
const yes = (p) => (value) => (value ? p : 1 - p);
const burglary = yes(0.001);
const earthquake = yes(0.002);
export const alarm = [[0.001, 0.29], [0.94, 0.95]]; // by burglary, then earthquake
const john = [0.05, 0.9]; // by alarm
const mary = [0.01, 0.7];

export const factors = [
  factor([2, 1, 1, 1, 1], ([b]) => burglary(b)),
  factor([1, 2, 1, 1, 1], ([, e]) => earthquake(e)),
  factor([2, 2, 2, 1, 1], ([b, e, a]) => yes(alarm[b][e])(a)),
  factor([1, 1, 2, 2, 1], ([, , a, j]) => yes(john[a])(j)),
  factor([1, 1, 2, 1, 2], ([, , a, , m]) => yes(mary[a])(m)),
];

// The chance that a variable is yes. `known` maps a variable to 0 or 1.
export function chance(variable, known, watch) {
  if (known.has(variable)) return known.get(variable);
  const order = variables.map((_, v) => v).filter((v) => v !== variable);
  return eliminate(factors, order, [...known], watch).data[1];
}
