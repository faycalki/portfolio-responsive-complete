"""Check VariableEliminationAlgorithm against brute-force enumeration on random Bayesian networks.

Usage: python check.py VARIABLE_ELIMINATION_SRC
  VARIABLE_ELIMINATION_SRC  the src folder of github.com/faycalki/VariableEliminationAlgorithm

Writes results.json next to this script.
"""
import contextlib
import io
import itertools
import json
import os
import random
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.abspath(sys.argv[1]))
with contextlib.redirect_stdout(io.StringIO()):  # the module prints its own examples when imported
    from BayesNetBackend import variable_elimination  # noqa: E402

SEED = 20261223
NETWORKS = 1000
TOLERANCE = 1e-9


def random_network(rng, pick, sizes):
    """One conditional probability table per variable, each with up to three earlier variables as parents."""
    tables = []
    for child, size in enumerate(sizes):
        parents = pick.sample(range(child), pick.randint(0, min(child, 3)))
        shape = [1] * len(sizes)
        for parent in parents:
            shape[parent] = sizes[parent]
        shape[child] = size
        table = rng.random(shape) + 0.01
        tables.append(table / table.sum(axis=child, keepdims=True))
    return tables


def enumerate_posterior(tables, sizes, query, evidence):
    """P(query | evidence), adding up the joint probability of every assignment that fits the evidence."""
    posterior = np.zeros(sizes[query])
    for assignment in itertools.product(*map(range, sizes)):
        if all(assignment[v] == value for v, value in evidence):
            joint = 1.0
            for table in tables:
                joint *= table[tuple(v if n > 1 else 0 for v, n in zip(assignment, table.shape))]
            posterior[assignment[query]] += joint
    return posterior / posterior.sum()


def main():
    rng, pick = np.random.default_rng(SEED), random.Random(SEED)
    mismatches, largest_error = 0, 0.0
    for _ in range(NETWORKS):
        sizes = [pick.randint(2, 3) for _ in range(pick.randint(3, 7))]
        tables = random_network(rng, pick, sizes)
        query = pick.randrange(len(sizes))
        order = [v for v in range(len(sizes)) if v != query]
        pick.shuffle(order)
        observed = pick.sample(order, pick.randint(0, min(3, len(order))))
        evidence = [(v, pick.randrange(sizes[v])) for v in observed]

        answer = np.ravel(variable_elimination(tables, order, evidence))
        expected = enumerate_posterior(tables, sizes, query, evidence)
        error = float(np.abs(answer - expected).max()) if answer.shape == expected.shape else float("inf")
        largest_error = max(largest_error, error)
        mismatches += error > TOLERANCE

    results = {
        "networks": NETWORKS,
        "variables_per_network": [3, 7],
        "values_per_variable": [2, 3],
        "mismatches_over_1e-9": mismatches,
        "largest_absolute_error": largest_error,
    }
    with open(os.path.join(HERE, "results.json"), "w") as f:
        json.dump(results, f, indent=1)
        f.write("\n")
    print(results)


if __name__ == "__main__":
    main()
