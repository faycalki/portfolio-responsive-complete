import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { inputs, posterior } from '../../assets/js/posterior.js';

// Recorded by running the original NumPy code. See checks/verify_python.py.
const python = JSON.parse(fs.readFileSync(new URL('../content/verified/backlog.json', import.meta.url), 'utf8'));
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-12, `${a} is not ${b}`);

test('uses the same probabilities as the Python check', () => {
  near(inputs.backlog, python.cpt.p_b[1]);
  near(inputs.lateDispatch.clear, python.cpt.p_d_given_b[0][1]);
  near(inputs.lateDispatch.backlog, python.cpt.p_d_given_b[1][1]);
  near(inputs.lateDelivery.onTime, python.cpt.p_l_given_d[0][1]);
  near(inputs.lateDelivery.late, python.cpt.p_l_given_d[1][1]);
});

test('matches the NumPy results and every term of the sum', () => {
  for (const [here, there, shown] of [['unknown', 'unknown', '20.0'], ['late', 'late', '55.6'], ['onTime', 'on_time', '12.2']]) {
    const r = posterior(here);
    const { posterior: value, terms } = python.observations[there];
    near(r.value, value);
    assert.equal((r.value * 100).toFixed(1), shown);
    near(r.terms['clear.onTime'].product, terms.b0d0);
    near(r.terms['clear.late'].product, terms.b0d1);
    near(r.terms['backlog.onTime'].product, terms.b1d0);
    near(r.terms['backlog.late'].product, terms.b1d1);
  }
});
