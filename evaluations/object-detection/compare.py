"""Compare object-detection-educator's automatic model choice with always using one model size.

Reads the files that detect.py wrote and writes results.json. Needs only the standard library.
"""
import gzip
import json
import os
import random

HERE = os.path.dirname(os.path.abspath(__file__))
SIZES = ["n", "s", "m", "b", "l", "x"]
THRESHOLDS = [0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 0.95]
RESAMPLES = 1000


def read(name):
    path = os.path.join(HERE, name)
    with (gzip.open if name.endswith(".gz") else open)(path, "rt") as f:
        return json.load(f)


def iou(a, b):
    """Overlap of two [left, top, right, bottom] boxes, from 0 to 1."""
    width = min(a[2], b[2]) - max(a[0], b[0])
    height = min(a[3], b[3]) - max(a[1], b[1])
    if width <= 0 or height <= 0:
        return 0
    both = width * height
    return both / ((a[2] - a[0]) * (a[3] - a[1]) + (b[2] - b[0]) * (b[3] - b[1]) - both)


def count(truth, found):
    """Correct, wrong and missed objects in one image.

    The most confident detection picks first. A match needs the same label and an IoU of at least 0.5.
    COCO's crowd regions are ignored: they are neither missed objects nor wrong detections.
    """
    objects, crowds = [], []
    for name, (x, y, width, height), is_crowd in truth:
        (crowds if is_crowd else objects).append((name, [x, y, x + width, y + height]))
    matched, wrong = set(), 0
    for name, _, box in sorted(found, key=lambda d: -d[1]):
        overlap, best = max(((iou(box, b), i) for i, (n, b) in enumerate(objects)
                             if n == name and i not in matched), default=(0, None))
        if overlap >= 0.5:
            matched.add(best)
        elif not any(n == name and iou(box, b) > 0.1 for n, b in crowds):
            wrong += 1
    return len(matched), wrong, len(objects) - len(matched)


def choose(found, threshold):
    """The project's rule: the first size whose detections all reach the threshold, else the largest."""
    for size in SIZES:
        if all(confidence >= threshold for _, confidence, _ in found[size]):
            return size
    return SIZES[-1]


def main():
    truth, detections = read("annotations.json.gz"), read("detections.json.gz")
    latency = read("latency.json")["mean_ms"]
    images = list(detections)
    counts = {i: {s: count(truth[i], detections[i][s]) for s in SIZES} for i in images}

    def score(sizes, sample=images):
        correct, wrong, missed = map(sum, zip(*(counts[i][sizes[i]] for i in sample)))
        precision, recall = correct / (correct + wrong), correct / (correct + missed)
        return precision, recall, 2 * precision * recall / (precision + recall)

    rng = random.Random(0)
    resamples = [rng.choices(images, k=len(images)) for _ in range(RESAMPLES)]

    def interval(values):
        values = sorted(values)
        return [round(values[int(q * RESAMPLES)], 4) for q in (0.025, 0.975)]

    largest = {i: SIZES[-1] for i in images}
    largest_f1 = [score(largest, r)[2] for r in resamples]

    def summary(sizes, milliseconds):
        f1 = [score(sizes, r)[2] for r in resamples]
        precision, recall, overall = (round(v, 4) for v in score(sizes))
        return {
            "precision": precision, "recall": recall, "f1": overall, "f1_95ci": interval(f1),
            "f1_minus_largest_95ci": interval([a - b for a, b in zip(f1, largest_f1)]),
            "mean_ms_per_image": round(milliseconds, 1),
        }

    results = {
        "images": len(images),
        "objects": sum(sum(counts[i]["x"][k] for k in (0, 2)) for i in images),
        "fixed_size": {s: summary({i: s for i in images}, latency[s]) for s in SIZES},
        "automatic": {},
    }
    for threshold in THRESHOLDS:
        sizes = {i: choose(detections[i], threshold) for i in images}
        # The rule runs every size up to the one it keeps
        spent = sum(sum(latency[s] for s in SIZES[:SIZES.index(sizes[i]) + 1]) for i in images)
        results["automatic"][str(threshold)] = {
            **summary(sizes, spent / len(images)),
            "images_per_size": {s: list(sizes.values()).count(s) for s in SIZES},
        }

    with_objects = [i for i in images if any(not crowd for _, _, crowd in truth[i])]
    silent = [i for i in with_objects if not detections[i]["n"]]
    results["smallest_model_found_nothing"] = {
        "images_with_objects": len(with_objects),
        "images": len(silent),
        "largest_model_found_a_correct_object": sum(counts[i]["x"][0] > 0 for i in silent),
    }
    with open(os.path.join(HERE, "results.json"), "w") as f:
        json.dump(results, f, indent=1)
        f.write("\n")


if __name__ == "__main__":
    main()
