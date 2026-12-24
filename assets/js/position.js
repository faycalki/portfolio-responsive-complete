// From the room scanner's main.py, lines 10 to 78, written again in JavaScript.
// site/tests/demos.test.mjs compares both functions with the original Python.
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

// One sentence for each kind of object, with the boxes it talks about.
export function sentences(found, width, height) {
  const kinds = new Map();
  for (const { name, box } of found) {
    if (!kinds.has(name)) kinds.set(name, []);
    kinds.get(name).push(box);
  }
  return [...kinds].map(([name, boxes]) => {
    const places = boxes.map((box) => calculatePosition(box, width, height)).join(', ');
    return { name, boxes, text: boxes.length === 1 ? `1 ${name} located ${places}.` : `${boxes.length} ${name}s located ${places}.` };
  });
}
