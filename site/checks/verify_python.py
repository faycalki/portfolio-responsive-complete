"""Check the numbers shown on the site against Faycal's original Python code.

    python3 site/checks/verify_python.py [--repos DIR] [--nhl DIR]

Clones two public repositories at pinned commits (or reuses DIR), runs the
original functions, and writes the results to site/content/verified/*.json.
The site's build and tests read those files, so a page can't show a number that
the original code did not produce. Needs Python 3.11+, git and NumPy.

The check of the NHL model also needs pandas. Give a clone of faycalki/IFT-6758 with --nhl
to repeat it. Without it, the last recorded result stays.
"""
import argparse
import collections
import ast
import contextlib
import importlib.util
import io
import itertools
import json
import pathlib
import random
import subprocess
import tempfile

import numpy as np

HERE = pathlib.Path(__file__).resolve().parent
OUT = HERE.parent / "content" / "verified"

REPOS = {
    "RSA_Encryption_and_decryption": "22c3c76",
    "sliding_puzzle_checker": "88400e35ebda7424b60b80a29011675917cdc5f4",
}


def checkout(root):
    """Clone what is missing, then pin every repository to its commit."""
    for name, commit in REPOS.items():
        path = root / name
        if not path.exists():
            url = f"https://github.com/faycalki/{name}.git"
            subprocess.run(["git", "clone", "--quiet", url, str(path)], check=True)
        head = subprocess.run(["git", "-C", str(path), "rev-parse", "HEAD"],
                              check=True, capture_output=True, text=True).stdout.strip()
        if not head.startswith(commit):
            subprocess.run(["git", "-C", str(path), "checkout", "--quiet", commit], check=True)


def load_module(path):
    spec = importlib.util.spec_from_file_location(path.stem, path)
    module = importlib.util.module_from_spec(spec)
    with contextlib.redirect_stdout(io.StringIO()):  # some modules print on import
        spec.loader.exec_module(module)
    return module


def load_function(path, name, scope=None):
    """Load one function, without importing the rest of its module."""
    tree = ast.parse(path.read_text())
    node = next(n for n in tree.body if isinstance(n, ast.FunctionDef) and n.name == name)
    node.decorator_list = []
    scope = {} if scope is None else scope
    exec(compile(ast.Module([node], []), str(path), "exec"), scope)
    return scope[name], (node.lineno, node.end_lineno)


def shot(nhl):
    """Distance, angle and chance of a goal from the project's own functions, at both nets."""
    import pandas as pd
    features, serving = nhl / "ift6758/features/feature_engineering.py", nhl / "serving/app.py"
    scope = {"np": np, "pd": pd}
    for path, name in ((features, "distance_from_net"), (features, "angle_from_net"), (serving, "predict_proba")):
        load_function(path, name, scope)

    # Intercept and coefficients as printed in the milestone 2 write-up.
    bias, weights = np.array([-0.791]), np.array([[-0.0344, -0.0142]])
    rows = [{"x": x, "y": y, "team": "A", "home_team": "A", "home_team_side": side}
            for x in (39, 50, 60, 69, 74, 79, 84, 88) for y in (-36, -22, -9, 0, 1, 10, 22, 36)
            for side in ("left", "right")]
    df = pd.DataFrame(rows)
    df.loc[df["home_team_side"] == "right", ["x", "y"]] *= -1    # the same shot at the other net
    df = scope["angle_from_net"](scope["distance_from_net"](df))
    scope.update(W=weights, b=bias)     # the server keeps its model in these two names
    chance = scope["predict_proba"](df[["distance_from_net", "angle_from_net"]].to_numpy())
    left = df["home_team_side"] == "left"
    assert np.allclose(chance[left], chance[~left])
    return {"bias": bias.tolist(), "weights": weights[0].tolist(), "cases": [
        {"x": int(r.x), "y": int(r.y), "distance": float(r.distance_from_net),
         "angle": float(r.angle_from_net), "chance": float(p)}
        for r, p in zip(df[left].itertuples(), chance[left])]}


def fermat(root):
    """Which bases coprime to 561 pass Fermat's test, and which pass the RSA project's test."""
    module = load_module(root / "RSA_Encryption_and_decryption/src/Modules/primality_tester_impl.py")
    n = 561
    coprime = [a for a in range(1, n) if np.gcd(a, n) == 1]
    fermat_pass = [a for a in coprime if pow(a, n - 1, n) == 1]

    original = random.sample
    miller_pass = []
    for a in coprime:
        module.random.sample = lambda population, k, a=a: [a]   # force this one base
        if module.primality_tester("-1", n, 1) == "is prime":
            miller_pass.append(a)
    module.random.sample = original
    assert len(coprime) == 320 and fermat_pass == coprime
    return {"n": n, "coprime": coprime, "fermat_pass": len(fermat_pass), "miller_pass": miller_pass}


def puzzle(root):
    """Ask the 2021 program which 3 x 3 positions can be reached from the solved board."""
    program = load_module(root / "sliding_puzzle_checker" / "src" / "sliding_puzzle_impl.py")
    solved = [1, 2, 3, 4, 5, 6, 7, 8, 0]
    boards = [[3, 2, 1, 4, 5, 6, 7, 8, 0], [1, 0, 2, 3, 4, 5, 6, 7, 8], [1, 7, 2, 6, 4, 5, 3, 8, 0]]
    rng = random.Random(2021)
    boards += [rng.sample(solved, 9) for _ in range(197)]
    cases = []
    for board in boards:
        (exists, _, _), _ = program.deduce_cycles(solved, board, 0)
        cases.append({"board": "".join(map(str, board)), "reachable": bool(exists)})

    # Every position of the 3 x 3 puzzle, against a search that starts from the solved board.
    reached = {tuple(solved)}
    queue = collections.deque(reached)
    while queue:
        board = queue.popleft()
        row, column = divmod(board.index(0), 3)
        for r, c in ((row - 1, column), (row + 1, column), (row, column - 1), (row, column + 1)):
            if 0 <= r < 3 and 0 <= c < 3:
                moved = list(board)
                moved[3 * row + column], moved[3 * r + c] = moved[3 * r + c], 0
                if tuple(moved) not in reached:
                    reached.add(tuple(moved))
                    queue.append(tuple(moved))
    wrong = boards = 0
    for board in itertools.permutations(range(9)):
        (exists, _, _), _ = program.deduce_cycles(solved, list(board), 0)
        boards += 1
        wrong += bool(exists) != (board in reached)
    return {"cases": cases, "all": {"boards": boards, "solvable": len(reached), "wrong": wrong}}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--repos", type=pathlib.Path, help="folder that holds (or gets) the clones")
    parser.add_argument("--nhl", type=pathlib.Path, help="clone of the NHL repository")
    args = parser.parse_args()
    with tempfile.TemporaryDirectory() as tmp:
        root = args.repos or pathlib.Path(tmp)
        checkout(root)
        results = {"fermat": fermat(root), "puzzle": puzzle(root)}
        if args.nhl:
            results["shot"] = shot(args.nhl)
            print("shot:   ", len(results["shot"]["cases"]), "shots")
    OUT.mkdir(parents=True, exist_ok=True)
    for name, data in results.items():
        (OUT / f"{name}.json").write_text(json.dumps(data, indent=1) + "\n")
    print("fermat: ", len(results["fermat"]["coprime"]), "coprime bases,",
          results["fermat"]["fermat_pass"], "pass Fermat,",
          len(results["fermat"]["miller_pass"]), "pass Miller:", results["fermat"]["miller_pass"])
    print("puzzle: ", [c["reachable"] for c in results["puzzle"]["cases"][:3]], "and", len(results["puzzle"]["cases"]) - 3, "more boards; all:", results["puzzle"]["all"])


if __name__ == "__main__":
    main()
