"""Run every YOLOv10 size in object-detection-educator on a random sample of COCO val2017.

Usage: python detect.py EDUCATOR_SRC COCO_DIR
  EDUCATOR_SRC  the src folder of github.com/faycalki/object-detection-educator, with the model weights
  COCO_DIR      holds instances_val2017.json; the sampled images are downloaded to COCO_DIR/images

Needs the YOLOv10 fork of ultralytics (github.com/THU-MIG/yolov10) and the project's own dependencies.
Writes detections.json.gz, annotations.json.gz and latency.json next to this script.
annotations.json.gz is part of the COCO annotations (cocodataset.org, CC BY 4.0).
"""
import gzip
import json
import os
import random
import statistics
import sys
import time
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
SEED = 20261223
IMAGES = 500
TIMED_IMAGES = 40


def write_gz(name, data):
    # mtime=0 keeps the file identical between runs
    with open(os.path.join(HERE, name), "wb") as f:
        f.write(gzip.compress(json.dumps(data, separators=(",", ":")).encode(), mtime=0))


def sample_images(coco_dir):
    with open(os.path.join(coco_dir, "instances_val2017.json")) as f:
        coco = json.load(f)
    ids = sorted(image["id"] for image in coco["images"])
    random.Random(SEED).shuffle(ids)
    ids = ids[:IMAGES]

    names = {c["id"]: c["name"] for c in coco["categories"]}
    truth = {i: [] for i in ids}
    for a in coco["annotations"]:
        if a["image_id"] in truth:
            truth[a["image_id"]].append([names[a["category_id"]], a["bbox"], a["iscrowd"]])

    paths = {}
    os.makedirs(os.path.join(coco_dir, "images"), exist_ok=True)
    for i in ids:
        paths[i] = os.path.join(coco_dir, "images", f"{i:012d}.jpg")
        if not os.path.exists(paths[i]):
            urllib.request.urlretrieve(
                f"https://s3.amazonaws.com/images.cocodataset.org/val2017/{i:012d}.jpg", paths[i])
    return paths, truth


def main():
    source, coco_dir = map(os.path.abspath, sys.argv[1:3])
    paths, truth = sample_images(coco_dir)

    os.chdir(source)  # the project loads its weights from a relative path
    sys.path.insert(0, source)
    import backend
    # Translation calls a web service and does not affect the detections
    backend.translate_name = lambda name, **languages: name

    def detect(image, size):
        return backend.detect_objects(paths[image], "en", "en", size)[1]

    timed = list(paths)[:TIMED_IMAGES]
    latency = {}
    for size in backend.model_sizes:
        for image in timed[:3]:
            detect(image, size)  # warm up
        times = []
        for image in timed:
            start = time.perf_counter()
            detect(image, size)
            times.append(1000 * (time.perf_counter() - start))
        latency[size] = round(statistics.mean(times), 1)
    with open(os.path.join(HERE, "latency.json"), "w") as f:
        json.dump({"images": len(timed), "mean_ms": latency}, f, indent=1)

    detections = {}
    for image in paths:
        detections[image] = {
            size: [[d["name"], round(d["confidence"], 4), [round(v, 1) for v in d["box"][0]]]
                   for d in detect(image, size)]
            for size in backend.model_sizes
        }
    write_gz("detections.json.gz", detections)
    write_gz("annotations.json.gz", truth)


if __name__ == "__main__":
    main()
