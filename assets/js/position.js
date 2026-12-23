// The rule from the scanner's main.py, lines 10 to 36, written again in JavaScript.
// site/tests/scanner.test.mjs compares it with the original Python.
export function calculatePosition(box, width, height) {
  const x = (box[0] + box[2]) / 2;
  const y = (box[1] + box[3]) / 2;
  const across = x < width / 3 ? 'to the left of the camera'
    : x > (2 * width) / 3 ? 'to the right of the camera'
      : 'in front of the camera';
  const down = y < height / 3 ? 'towards the top of the view'
    : y > (2 * height) / 3 ? 'towards the bottom of the view'
      : 'at the center of the view';
  return `${across} and ${down}`;
}
