"""Check the numbers shown on the site against Faycal's original Python code.

    python3 site/checks/verify_python.py [--repos DIR] [--nhl DIR]

Clones five public repositories at pinned commits (or reuses DIR), runs the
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
import os
import pathlib
import random
import subprocess
import tempfile
from types import SimpleNamespace

import numpy as np

HERE = pathlib.Path(__file__).resolve().parent
OUT = HERE.parent / "content" / "verified"

REPOS = {
    "room-scanner-rpi": "51a64e2",
    "VariableEliminationAlgorithm": "3836e3df810ca1264bdab182e776b933db747682",
    "RSA_Encryption_and_decryption": "22c3c76",
    "sliding_puzzle_checker": "88400e35ebda7424b60b80a29011675917cdc5f4",
    "ai-vs-words": "077d4244fbd239b1350ebafc8ee6f3b92d879310",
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
    """Load one function, without importing a module that needs a Raspberry Pi."""
    tree = ast.parse(path.read_text())
    node = next(n for n in tree.body if isinstance(n, ast.FunctionDef) and n.name == name)
    node.decorator_list = []
    scope = {} if scope is None else scope
    exec(compile(ast.Module([node], []), str(path), "exec"), scope)
    return scope[name], (node.lineno, node.end_lineno)


def scanner(root):
    """Phrases for box centres on, just before and just after each boundary."""
    position, lines = load_function(root / "room-scanner-rpi/src/main.py", "calculate_position")
    width, height = 1200, 900          # both divide by 3, so a centre can sit on a boundary
    step = 1
    xs = [0, 400 - step, 400, 400 + step, 600, 800 - step, 800, 800 + step, width]
    ys = [0, 300 - step, 300, 300 + step, 450, 600 - step, 600, 600 + step, height]
    cases = []
    for x, y in itertools.product(xs, ys):
        box = [x - 60, y - 45, x + 60, y + 45]
        cases.append({"box": box, "centre": [x, y], "phrase": position(box, width, height)})

    # Two boxes with one centre and very different sizes get one phrase: size, the only
    # hint about distance in a single box, never enters the calculation.
    small = position([590, 440, 610, 460], width, height)
    large = position([100, 50, 1100, 850], width, height)
    assert small == large
    return {"width": width, "height": height, "lines": lines, "cases": cases,
            "same_centre_other_size": {"small": small, "large": large}}


def wiring(root):
    """What the published program says when its two halves talk to each other.

    Runs the original detect_objects, get_best_model and get_detections (detector.py) and
    the original process_image (main.py). Only the neural network, the web request, the
    translation and the speaker are replaced.
    """
    detector, main_py = (root / "room-scanner-rpi/src" / f for f in ("detector.py", "main.py"))
    width, height, box = 1200, 900, [900.0, 640.0, 1100.0, 880.0]   # a chair, bottom right

    found = SimpleNamespace(cls=0, conf=0.9, xyxy=np.array([box]))
    result = SimpleNamespace(boxes=[found], names={0: "chair"}, plot=lambda: np.zeros((1, 1, 3), np.uint8))
    server = {
        "models": {"n": lambda path: [result]}, "model_sizes": ["n"], "np": np, "os": os,
        "Image": SimpleNamespace(fromarray=lambda a: a), "DEFAULT_MINIMUM_INFERENCE": 0.9,
        "translate_name": lambda name, **_: name, "secure_filename": lambda name: name,
        "jsonify": lambda data: data, "app": SimpleNamespace(config={"UPLOAD_FOLDER": "."}),
    }
    for name in ("detect_objects", "get_best_model", "get_detections"):
        load_function(detector, name, server)

    spoken = []

    def post(url, files, data):
        server["request"] = SimpleNamespace(files={"file": SimpleNamespace(filename="current.png")}, form=data)
        reply = server["get_detections"]()
        return SimpleNamespace(status_code=200, json=lambda: reply)

    client = {"requests": SimpleNamespace(post=post, RequestException=OSError),
              "synthesize_audio": lambda text, language: spoken.append(text)}
    for name in ("calculate_position", "process_image"):
        load_function(main_py, name, client)
    with contextlib.redirect_stdout(io.StringIO()):
        client["process_image"](str(main_py), "en")   # any file will do as the picture
        sent = server["get_detections"]()
    return {"box": box, "width": width, "height": height,
            "sent": sorted(sent) + sorted(sent["detections"][0]),
            "spoken": spoken[0], "rule": client["calculate_position"](box, width, height)}


def backlog(root):
    """P(backlog | delivery) with the original code, then by listing every outcome."""
    module = load_module(root / "VariableEliminationAlgorithm/src/BayesNetBackend.py")
    p_b = np.array([0.80, 0.20])
    p_d_b = np.array([[0.90, 0.10], [0.10, 0.90]])   # rows: backlog, columns: late dispatch
    p_l_d = np.array([[0.95, 0.05], [0.45, 0.55]])   # rows: late dispatch, columns: late delivery

    factors = [p_b.reshape(2, 1, 1), p_d_b.reshape(2, 2, 1), p_l_d.reshape(1, 2, 2)]
    observations = {"unknown": None, "late": 1, "on_time": 0}
    result = {}
    for name, seen in observations.items():
        evidence = None if seen is None else [(2, seen)]
        order = [1, 2] if seen is None else [1]
        with contextlib.redirect_stdout(io.StringIO()):
            posterior = module.variable_elimination(factors, order, evidence).ravel()

        total, backlog_total = 0.0, 0.0
        terms = {}
        for b, d, l in itertools.product((0, 1), repeat=3):
            if seen is not None and l != seen:
                continue
            p = p_b[b] * p_d_b[b, d] * p_l_d[d, l]
            total += p
            backlog_total += p * b
            terms[f"b{b}d{d}"] = terms.get(f"b{b}d{d}", 0.0) + p
        assert np.isclose(posterior[1], backlog_total / total, atol=1e-12), name
        result[name] = {"posterior": float(posterior[1]),
                        "terms": {k: round(float(v), 10) for k, v in terms.items()}}

    shown = {k: f"{100 * v['posterior']:.1f}%" for k, v in result.items()}
    assert shown == {"unknown": "20.0%", "late": "55.6%", "on_time": "12.2%"}, shown
    return {"cpt": {"p_b": p_b.tolist(), "p_d_given_b": p_d_b.tolist(), "p_l_given_d": p_l_d.tolist()},
            "observations": result}


def shot(nhl):
    """Distance, angle and each baseline's chance of a goal from the project's own functions, at
    both nets. The fitted numbers and the ROC AUC are read from the tables of the write-up."""
    import pandas as pd
    features, serving = nhl / "ift6758/features/feature_engineering.py", nhl / "serving/app.py"
    scope = {"np": np, "pd": pd}
    for path, name in ((features, "distance_from_net"), (features, "angle_from_net"), (serving, "predict_proba")):
        load_function(path, name, scope)

    post = (nhl / "Blog Post Template/_posts/2026-11-27-milestone-2.md").read_text()

    def row(label, header):
        """Cells of the row that starts with this label, in the first table with this header."""
        lines = post[post.index(header):].splitlines()
        return next([c.strip().replace("\u2212", "-") for c in line.strip("| ").split("|")][1:]
                    for line in lines if line.startswith(f"| {label} |"))

    baselines = {"distance": ("distance", "Distance", ["distance_from_net"]),
                 "angle": ("angle", "Angle", ["angle_from_net"]),
                 "both": ("distance + angle", "Distance + Angle", ["distance_from_net", "angle_from_net"])}
    rows = [{"x": x, "y": y, "team": "A", "home_team": "A", "home_team_side": side}
            for x in (39, 50, 60, 69, 74, 79, 84, 88) for y in (-36, -22, -9, 0, 1, 10, 22, 36)
            for side in ("left", "right")]
    df = pd.DataFrame(rows)
    df.loc[df["home_team_side"] == "right", ["x", "y"]] *= -1    # the same shot at the other net
    df = scope["angle_from_net"](scope["distance_from_net"](df))
    left = df["home_team_side"] == "left"
    cases = [{"x": int(r.x), "y": int(r.y), "distance": float(r.distance_from_net),
              "angle": float(r.angle_from_net), "chance": {}} for r in df[left].itertuples()]
    models = {}
    for name, (fitted, tested, columns) in baselines.items():
        intercept, coefficients = row(f"LR, {fitted}", "| Model | Intercept | Coefficients |")[:2]
        weights = [float(c.split(" per ")[0]) for c in coefficients.split(", ")]
        units = ["ft" if c == "distance_from_net" else "degree" for c in columns]
        assert [c.split(" per ")[1] for c in coefficients.split(", ")] == units, coefficients
        auc = float(row(f"LogReg - {tested}", "| Model | Validation AUC | Test AUC (2023/24 regular season) |")[1])
        models[name] = {"bias": float(intercept), "weights": weights, "auc": auc}
        scope.update(W=np.array([weights]), b=np.array([float(intercept)]))     # the server's names for its model
        chance = scope["predict_proba"](df[columns].to_numpy())
        assert np.allclose(chance[left], chance[~left])
        for case, p in zip(cases, chance[left]):
            case["chance"][name] = float(p)
    return {"models": models, "cases": cases}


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


def degree(draws=2000, points=10, sigma=2.5):
    """Line against degree-4 polynomial on fresh draws, in the setting of the repository's
    fourth plot. This is a new NumPy check, not the original PyTorch code."""
    rng = np.random.default_rng(0)
    true = lambda x: 4.2 * x - 6.0
    wins, line_err, poly_err = 0, [], []
    for _ in range(draws):
        x, xt = rng.uniform(0, 10, points), rng.uniform(0, 10, points)
        y, yt = true(x) + rng.normal(0, sigma, points), true(xt) + rng.normal(0, sigma, points)
        fit = lambda d: np.linalg.lstsq(np.vander(x, d + 1), y, rcond=None)[0]
        errs = [float(np.mean((np.polyval(fit(d), xt) - yt) ** 2)) for d in (1, 4)]
        line_err.append(errs[0]); poly_err.append(errs[1])
        wins += errs[0] < errs[1]
    return {"draws": draws, "points": points, "sigma": sigma, "line_better": wins,
            "median_test_mse": {"line": round(float(np.median(line_err)), 2),
                                "degree_4": round(float(np.median(poly_err)), 2)}}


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


def words(root):
    """Play the 2024 word solver on every word in its list, with its own scoring, clue and filter
    functions, and compare it with guessing any word that still fits. Words that have given the same
    clues so far share one game, which leaves every guess unchanged."""
    source = root / "ai-vs-words" / "src"
    with contextlib.chdir(source):       # the project loads its word list from a relative path
        program = load_module(source / "aivswords_backend.py")
    every = program.word_list
    gain = program.simulate_guess_patterns
    openers = {word: gain(word, every)[1] for word in every}
    needed, games = {}, {}

    def remaining(candidates, guess, clue):
        wrong = program.get_wrong_letters(guess, clue)
        return [word for word in candidates if program.is_consistent(word, clue, wrong)]

    def play(candidates, targets, path):
        gains = openers if not path else {word: gain(word, candidates)[1] for word in candidates}
        guess = max(candidates, key=gains.get)     # the first of the best, as in word_ig_solver
        groups = {}
        for target in targets:
            groups.setdefault(program.check_letters(target, guess), []).append(target)
        for clue, group in groups.items():
            left = [] if clue == guess.upper() else remaining(candidates, guess, clue)
            turn = [*path, f"{guess} {clue} {len(candidates)} {len(left)} {gains[guess]:.4f}"]
            if left:
                play(left, group, turn)
            else:
                needed[guess], games[guess] = len(turn), turn

    def play_randomly(seed):
        rng = random.Random(seed)
        for target in every:
            candidates, turns = every, 0
            while True:
                guess = rng.choice(candidates)
                turns += 1
                clue = program.check_letters(target, guess)
                if clue == guess.upper():
                    break
                candidates = remaining(candidates, guess, clue)
            yield turns

    def summary(turns):
        counts = collections.Counter(turns)
        return {"games": len(turns), "mean": round(sum(turns) / len(turns), 3),
                "within_6": round(sum(n for t, n in counts.items() if t <= 6) / len(turns), 4),
                "by_guesses": {t: counts[t] for t in sorted(counts)}}

    play(every, every, [])
    ranked = sorted(every, key=openers.get, reverse=True)
    shown = [*ranked[:5], ranked[len(ranked) // 2], *ranked[-3:]]
    return {"words": len(every), "openers": {word: round(openers[word], 3) for word in shown},
            "solver": summary([needed[word] for word in every]),
            "random": summary([n for seed in range(4) for n in play_randomly(seed)]),
            "needed": "".join(f"{needed[word]:x}" for word in every),
            "games": {word: games[word] for word in ["spike", "proof", "model", "wines", *every[::80]]}}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--repos", type=pathlib.Path, help="folder that holds (or gets) the clones")
    parser.add_argument("--nhl", type=pathlib.Path, help="clone of the NHL repository")
    args = parser.parse_args()
    with tempfile.TemporaryDirectory() as tmp:
        root = args.repos or pathlib.Path(tmp)
        checkout(root)
        results = {"scanner": {**scanner(root), "program": wiring(root)}, "backlog": backlog(root), "fermat": fermat(root),
                   "degree": degree(), "puzzle": puzzle(root),
                   "words": words(root)}
        if args.nhl:
            results["shot"] = shot(args.nhl)
            print("shot:   ", len(results["shot"]["cases"]), "shots,", results["shot"]["models"])
    OUT.mkdir(parents=True, exist_ok=True)
    for name, data in results.items():
        (OUT / f"{name}.json").write_text(json.dumps(data, indent=1) + "\n")
    print("scanner:", len(results["scanner"]["cases"]), "boxes, lines", results["scanner"]["lines"])
    print("program:", results["scanner"]["program"]["spoken"], "| rule:", results["scanner"]["program"]["rule"])
    print("backlog:", {k: round(v["posterior"], 6) for k, v in results["backlog"]["observations"].items()})
    print("fermat: ", len(results["fermat"]["coprime"]), "coprime bases,",
          results["fermat"]["fermat_pass"], "pass Fermat,",
          len(results["fermat"]["miller_pass"]), "pass Miller:", results["fermat"]["miller_pass"])
    print("degree: ", results["degree"])
    print("puzzle: ", [c["reachable"] for c in results["puzzle"]["cases"][:3]], "and", len(results["puzzle"]["cases"]) - 3, "more boards; all:", results["puzzle"]["all"])
    print("words:  ", {k: results["words"][k] for k in ("words", "openers", "solver", "random")})


if __name__ == "__main__":
    main()
