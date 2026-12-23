// The delivery example: Backlog -> Late dispatch -> Late delivery.
// site/tests/backlog.test.mjs compares it with the original NumPy code.
export const inputs = {
  backlog: 0.2,
  lateDispatch: { backlog: 0.9, clear: 0.1 },
  lateDelivery: { late: 0.55, onTime: 0.05 },
};

const seen = {
  unknown: () => 1,
  late: (d) => inputs.lateDelivery[d],
  onTime: (d) => 1 - inputs.lateDelivery[d],
};

// One product for each combination of backlog and dispatch state.
export function terms(delivery) {
  const out = {};
  for (const b of ['backlog', 'clear']) {
    const prior = b === 'backlog' ? inputs.backlog : 1 - inputs.backlog;
    for (const d of ['late', 'onTime']) {
      const p = inputs.lateDispatch[b];
      const dispatch = d === 'late' ? p : 1 - p;
      const factors = delivery === 'unknown' ? [prior, dispatch] : [prior, dispatch, seen[delivery](d)];
      out[`${b}.${d}`] = { factors, product: factors.reduce((x, y) => x * y, 1) };
    }
  }
  return out;
}

export function posterior(delivery) {
  const t = terms(delivery);
  const backlog = t['backlog.late'].product + t['backlog.onTime'].product;
  const clear = t['clear.late'].product + t['clear.onTime'].product;
  return { terms: t, backlog, clear, value: backlog / (backlog + clear) };
}
