// My three logistic regression baselines from the NHL expected goals project. The fitted
// numbers and the ROC AUC on the held-out 2023-24 regular season are the ones in the project's
// write-up. site/tests/shot.test.mjs compares this file with that write-up and with the
// original Python functions.
export const models = {
  distance: { name: 'Distance only', intercept: -1.255, perFoot: -0.0327, perDegree: 0, auc: 0.689 },
  angle: { name: 'Angle only', intercept: -1.944, perFoot: 0, perDegree: -0.0099, auc: 0.561 },
  both: { name: 'Distance and angle', intercept: -0.791, perFoot: -0.0344, perDegree: -0.0142, auc: 0.714 },
};

const NET_X = 89; // feet from centre ice

// x and y are rink coordinates in feet, for a team that shoots at the net on the right.
export function shot(x, y, model = models.both) {
  const distance = Math.hypot(NET_X - x, y);
  const angle = (Math.atan2(Math.abs(y), NET_X - x) * 180) / Math.PI;
  const score = model.intercept + model.perFoot * distance + model.perDegree * angle;
  return { model, distance, angle, score, chance: 1 / (1 + Math.exp(-score)) };
}

const fixed = (v, n) => v.toFixed(n).replace('-', '−');

// The chance, and the part of the position that the model reads.
export const describe = ({ model, distance, angle, chance }) => ({
  chance: `${Math.round(chance * 100)}%`,
  where: [
    model.perFoot && `${Math.round(distance)} ft from the net`,
    model.perDegree && `${Math.round(angle)}° from straight on`,
  ].filter(Boolean).join(', '),
});

export const knows = (model) => {
  if (!model.perDegree) return 'It knows only the distance, not the angle, the goalie or the pass before the shot.';
  if (!model.perFoot) return 'It knows only the angle, not the distance, the goalie or the pass before the shot.';
  return 'It knows only the distance and the angle, not the goalie or the pass before the shot.';
};

export const working = ({ model, distance, angle, score, chance }) => [
  fixed(model.intercept, 3),
  model.perFoot && `${-model.perFoot} × ${distance.toFixed(1)} ft`,
  model.perDegree && `${-model.perDegree} × ${angle.toFixed(1)}°`,
].filter(Boolean).join(' − ') + ` = ${fixed(score, 2)}. `
  + `The logistic function turns ${fixed(score, 2)} into ${(chance * 100).toFixed(1)}%.`;
