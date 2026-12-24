// The three patterns from FractalController.java, written again in JavaScript.
// site/tests/demos.test.mjs compares every line they draw with the original Java.
//
// The original draws as it recurses. These return the shapes level by level instead, so that
// the page can show the recursion as it grows. A shape is a list of x and y values.
function levels(first, shape, next) {
  const out = [];
  for (let calls = [first]; calls.length;) {
    out.push(calls.map(shape));
    calls = calls.flatMap(next);
  }
  return out;
}

const ROOT3 = Math.sqrt(3);
const triangle = ([x, y, size]) => [x, y, x - size, y + ROOT3 * size, x + size, y + ROOT3 * size];
const triangles = (x, y, size) => levels([x, y, size], triangle, (call) => {
  const half = call[2] / 2;
  const p = triangle(call);
  return half < 1 ? [] : [[p[0], p[1], half], [p[2], p[3], half], [p[4], p[5], half]];
});

const tree = (x, y, size) => levels(
  [x, y, size, 0],
  ([x1, y1, length, angle]) => [x1, y1, x1 + length * Math.cos(angle), y1 + length * Math.sin(angle)],
  ([x1, y1, length, angle]) => {
    const [x2, y2] = [x1 + length * Math.cos(angle), y1 + length * Math.sin(angle)];
    return length * 0.8 < 3 ? [] : [[x2, y2, length * 0.8, angle + Math.PI / 6], [x2, y2, length * 0.8, angle - Math.PI / 6]];
  },
);

const squares = (x, y, size) => levels(
  [x, y, size],
  ([x1, y1, side]) => [x1, y1, x1 + side, y1, x1 + side, y1 + side, x1, y1 + side],
  ([x1, y1, side]) => {
    const half = side / 2;
    return half < 3 ? [] : [[x1, y1, half], [x1 + half, y1, half], [x1 + half, y1 + half, half], [x1, y1 + half, half]];
  },
);

export const patterns = { triangles, tree, squares };
