// My distance-and-angle baseline from the NHL expected goals project. The three numbers are
// the ones in the project's write-up. site/tests/shot.test.mjs compares this file with the
// original Python functions.
export const model = { intercept: -0.791, perFoot: -0.0344, perDegree: -0.0142 };

const NET_X = 89; // feet from centre ice

// x and y are rink coordinates in feet, for a team that shoots at the net on the right.
export function shot(x, y) {
  const distance = Math.hypot(NET_X - x, y);
  const angle = (Math.atan2(Math.abs(y), NET_X - x) * 180) / Math.PI;
  const score = model.intercept + model.perFoot * distance + model.perDegree * angle;
  return { distance, angle, score, chance: 1 / (1 + Math.exp(-score)) };
}

const fixed = (v, n) => v.toFixed(n).replace('-', '−');

export const describe = ({ distance, angle, chance }) => ({
  chance: `${Math.round(chance * 100)}%`,
  where: `${Math.round(distance)} ft from the net, ${Math.round(angle)}° from straight on`,
});

export const working = ({ distance, angle, score, chance }) => `${fixed(model.intercept, 3)} − ${-model.perFoot} × ${distance.toFixed(1)} ft − ${-model.perDegree} × ${angle.toFixed(1)}° = ${fixed(score, 2)}. `
  + `The logistic function turns ${fixed(score, 2)} into ${(chance * 100).toFixed(1)}%.`;
