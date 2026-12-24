"""Check the demo pages against Faycal's original Python and Java code.

    python3 site/checks/verify_demos.py [--repos DIR]

Clones five public repositories at pinned commits (or reuses DIR), runs the
original functions, and writes the results to site/content/verified/demos.json.
site/tests/demos.test.mjs checks that the pages give the same results.
Needs Python 3.10+, git, Node, NumPy, PyTorch and a Java compiler.
"""
import argparse
import ast
import contextlib
import io
import itertools
import json
import pathlib
import random
import re
import subprocess
import tempfile
import types
from unittest import mock

import numpy as np
import torch

HERE = pathlib.Path(__file__).resolve().parent
SITE = HERE.parent.parent
OUT = HERE.parent / "content" / "verified" / "demos.json"

REPOS = {
    "MultivariateRegression": "2a772d755d45285861db8dfd3e4048b4717d4e4f",
    "VariableEliminationAlgorithm": "3836e3df810ca1264bdab182e776b933db747682",
    "room-scanner-rpi": "51a64e2eb11bd7684d90d8184da71356b162f0e3",
    "object-detection-educator": "01c91ecd1cc0d7ee15e08154f43ce21137401155",
    "java-fractals-generator": "9a1fcd103d9f78de89d47a485d1966e4fe558450",
}


def checkout(root):
    """Clone what is missing, then make sure that every repository is at its commit."""
    for name, commit in REPOS.items():
        path = root / name
        if not path.exists():
            subprocess.run(["git", "clone", "--quiet", f"https://github.com/faycalki/{name}.git", str(path)], check=True)
        head = subprocess.run(["git", "-C", str(path), "rev-parse", "HEAD"], check=True, capture_output=True, text=True).stdout.strip()
        if head != commit:
            subprocess.run(["git", "-C", str(path), "checkout", "--quiet", commit], check=True)


def functions(path, names, scope):
    """Load functions by name, also nested ones, without running the rest of the file."""
    tree = ast.parse(path.read_text())
    found = [n for n in ast.walk(tree) if isinstance(n, ast.FunctionDef) and n.name in names]
    assert {n.name for n in found} == set(names)
    exec(compile(ast.Module(found, []), str(path), "exec"), scope)
    return [scope[name] for name in names]


def regression(root):
    """Gradient descent and the closed form on random data, in double precision like JavaScript."""
    torch.set_default_dtype(torch.float64)
    scope = {"torch": torch, "random": random, "np": np}
    names = ["generalized_creation_of_hypothesis_function", "l2_norm_error", "l2_regularization",
             "total_l2_norm_loss_with_regularization", "machine_learning", "closed_form_multivariate_solution", "simple_f", "make_data"]
    hypothesis, error, _, _, learn, solve, truth, make_data = functions(root / "MultivariateRegression/src/multivariate_linear_regression.py", names, scope)
    random.seed(6)
    cases = []
    for noise, count, degree, lam in [(2.5, 25, 1, 0), (5, 25, 1, 0), (2.5, 250, 1, 0), (2.5, 10, 4, 0), (2.5, 10, 4, 0.1), (8, 15, 2, 1), (0, 10, 3, 10), (4, 50, 6, 0.01), (10, 100, 5, 0)]:
        x, y = make_data(truth, (0, 10), noise, count)
        start = [random.uniform(-0.01, 0.01), random.uniform(-0.01, 0.01)]
        w = torch.tensor(start).reshape(2, 1)
        with contextlib.redirect_stdout(io.StringIO()):  # the original prints every step
            learned = learn(w, 0.01, 1000, x, y, hypothesis(w), lam)
            solved = solve(x, y, degree, lam)
            grid = torch.arange(0.0, 11.0).reshape(-1, 1)
            curves = [hypothesis(v)(grid).flatten().tolist() for v in (learned, solved)]
            errors = [error(hypothesis(v)(x), y).item() for v in (learned, solved)]
        cases.append({"x": x.flatten().tolist(), "y": y.flatten().tolist(), "start": start, "degree": degree, "lambda": lam,
                      "learned": curves[0], "solved": curves[1], "errors": errors})
    return cases


def bayes(root):
    """The burglar alarm network, for every combination of unknown, no and yes."""
    names = ["generate_factor", "restrict", "multiplication", "normalize", "marginalize", "variable_elimination"]
    eliminate = functions(root / "VariableEliminationAlgorithm/src/BayesNetBackend.py", names, {"np": np})[-1]
    yes = lambda p: [1 - p, p]
    alarm = np.array([[yes(0.001), yes(0.29)], [yes(0.94), yes(0.95)]])
    factors = [np.array(yes(0.001)).reshape(2, 1, 1, 1, 1), np.array(yes(0.002)).reshape(1, 2, 1, 1, 1), alarm.reshape(2, 2, 2, 1, 1),
               np.array([yes(0.05), yes(0.9)]).reshape(1, 1, 2, 2, 1), np.array([yes(0.01), yes(0.7)]).reshape(1, 1, 2, 1, 2)]
    out = {}
    for combination in itertools.product((None, 0, 1), repeat=5):
        evidence = [(v, value) for v, value in enumerate(combination) if value is not None]
        out["".join("?" if v is None else str(v) for v in combination)] = [
            float(combination[q]) if combination[q] is not None
            else eliminate(factors, [v for v in range(5) if v != q], evidence).flatten()[1].item() for q in range(5)]
    return out


def photos():
    """The photos and their detections, as the pages have them."""
    script = f"import {{ photos }} from '{SITE}/assets/js/photos.js'; console.log(JSON.stringify(photos))"
    return json.loads(subprocess.run(["node", "--input-type=module", "-e", script], check=True, capture_output=True, text=True).stdout)


def scanner(root):
    """What the main program says about each photo: with the box passed on, and as published."""
    path = root / "room-scanner-rpi/src/main.py"
    said = []
    requests = types.SimpleNamespace(post=None, RequestException=OSError)
    scope = {"requests": requests, "synthesize_audio": lambda text, language: said.append(text)}
    position, process = functions(path, ["calculate_position", "process_image"], scope)

    def run(reply):
        requests.post = lambda *_, **__: types.SimpleNamespace(status_code=200, json=lambda: reply)
        with contextlib.redirect_stdout(io.StringIO()), mock.patch("builtins.open", mock.mock_open(read_data=b"")):
            process("current.png", "en")
        return said.pop()

    rooms = {}
    for name, photo in photos().items():
        if "scanner" not in photo:
            continue
        found = photo["scanner"]["found"]
        rooms[name] = {
            "passed_on": run({"image_width": photo["width"], "image_height": photo["height"],
                              "detections": [{"translated_name": d["name"], "bounding_box": d["box"]} for d in found]}),
            # detector.py, lines 170 to 178: the box is called "box" and is a list in a list
            "published": run({"model_size": "n", "detections": [{"name": d["name"], "translated_name": d["name"], "confidence": d["confidence"], "box": [d["box"]]} for d in found]}),
        }
    # Centres on each boundary, and one pixel to each side of it.
    edges = {f"{x},{y}": position([x - 60, y - 45, x + 60, y + 45], 1200, 900)
             for x, y in itertools.product([0, 399, 400, 401, 600, 799, 800, 801, 1200], [0, 299, 300, 301, 450, 599, 600, 601, 900])}
    return {"rooms": rooms, "edges": edges}


def game(root):
    """Hints of the guessing game: the letters revealed so far, and what the window shows."""
    reveal, show = functions(root / "object-detection-educator/src/educational_game.py", ["reveal_hint", "update_word_display"], {"random": random})
    random.seed(1)
    out = []
    for word in ["chaise", "botella", "kühlschrank", "forno"]:
        revealed = set()
        for _ in range(3):
            out.append({"word": word, "revealed": sorted(revealed), "shown": show(word, set(), revealed)})
            reveal(word, set(), revealed)
    return out


# Stands in for JavaFX: takes the drawing commands and prints the corners of each shape.
STUBS = {
    "javafx/scene/paint/Color.java": "package javafx.scene.paint; public class Color { public Color(double r, double g, double b, double a) {} }",
    "javafx/scene/effect/BlendMode.java": "package javafx.scene.effect; public enum BlendMode { ADD, BLUE, COLOR_BURN, COLOR_DODGE, DARKEN, DIFFERENCE, EXCLUSION, GREEN, HARD_LIGHT, LIGHTEN, MULTIPLY, OVERLAY, RED, SCREEN, SOFT_LIGHT, SRC_ATOP, SRC_OVER }",
    "javafx/scene/canvas/Canvas.java": "package javafx.scene.canvas; public class Canvas { public double getWidth() { return 0; } public double getHeight() { return 0; } }",
    "javafx/scene/canvas/GraphicsContext.java": """package javafx.scene.canvas;
public class GraphicsContext {
  private final StringBuilder shape = new StringBuilder();
  public void setStroke(javafx.scene.paint.Color c) {}
  public void save() {} public void restore() {} public void closePath() {}
  public void clearRect(double a, double b, double c, double d) {}
  public void beginPath() { shape.setLength(0); }
  public void moveTo(double x, double y) { shape.append(x).append(' ').append(y); }
  public void lineTo(double x, double y) { shape.append(' ').append(x).append(' ').append(y); }
  public void stroke() { System.out.println(shape); }
  public void strokePolygon(double[] x, double[] y, int n) {
    beginPath(); moveTo(x[0], y[0]); for (int i = 1; i < n; i++) lineTo(x[i], y[i]); stroke();
  }
}""",
    "FractalView.java": """public class FractalView {
  private final javafx.scene.canvas.GraphicsContext gc = new javafx.scene.canvas.GraphicsContext();
  public javafx.scene.canvas.GraphicsContext getGraphicsContext() { return gc; }
  public javafx.scene.canvas.Canvas getCanvas() { return new javafx.scene.canvas.Canvas(); }
}""",
    "Run.java": """public class Run {
  public static void main(String[] a) {
    FractalModel model = new FractalModel();
    model.setCurrentPattern(Integer.parseInt(a[0]));
    new FractalController(model, new FractalView()).drawClickEvent(300, 200);
  }
}""",
}


def fractals(root):
    """Every shape that a click at (300, 200) draws, summed up by its number and its corners."""
    out = {}
    with tempfile.TemporaryDirectory() as folder:
        folder = pathlib.Path(folder)
        for name, text in STUBS.items():
            (folder / name).parent.mkdir(parents=True, exist_ok=True)
            (folder / name).write_text(text)
        source = root / "java-fractals-generator/src"
        files = [str(p) for p in folder.rglob("*.java")] + [str(source / "FractalController.java"), str(source / "FractalModel.java")]
        subprocess.run(["javac", "-d", str(folder / "out"), *files], check=True)
        for number, name in enumerate(["triangles", "tree", "squares"]):
            text = subprocess.run(["java", "-cp", str(folder / "out"), "Run", str(number)], check=True, capture_output=True, text=True).stdout
            shapes = sorted(tuple(round(float(v), 6) + 0.0 for v in line.split()) for line in text.splitlines())
            every = max(1, len(shapes) // 40)
            out[name] = {"count": len(shapes), "sums": [round(sum(column), 2) for column in zip(*shapes)], "every": every, "shapes": shapes[::every]}
    return out


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--repos", type=pathlib.Path)
    args = parser.parse_args()
    with tempfile.TemporaryDirectory() as folder:
        root = args.repos or pathlib.Path(folder)
        checkout(root)
        results = {name: check(root) for name, check in (("regression", regression), ("bayes", bayes), ("scanner", scanner), ("game", game), ("fractals", fractals))}
    text = json.dumps({"commits": REPOS, **results}, ensure_ascii=False, separators=(",", ":"))
    OUT.write_text(re.sub(r'("(?:regression|bayes|scanner|game|fractals)":)', r"\n\1", text) + "\n")
    print("regression:", len(results["regression"]), "fits, bayes:", len(results["bayes"]), "combinations, fractals:", {k: v["count"] for k, v in results["fractals"].items()})
    print(json.dumps(results["scanner"]["rooms"], indent=1))


if __name__ == "__main__":
    main()
