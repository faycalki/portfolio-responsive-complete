// The position simulation: move the box, read the phrase.
import { calculatePosition } from './position.js';

const WIDTH = 1200;
const HEIGHT = 900;
const HALF = [100, 130];

for (const figure of document.querySelectorAll('[data-scanner]')) {
  const find = (name) => figure.querySelector(`[data-${name}]`);
  const svg = figure.querySelector('svg');
  const target = find('target');
  const [x, y] = [find('x'), find('y')];
  const [phrase, working, bounds] = [find('phrase'), find('working'), find('bounds')];
  const start = [x.value, y.value];

  const place = (value, third, names) => (value < third ? names[0] : value > 2 * third ? names[2] : names[1]);

  function draw() {
    const [cx, cy] = [Number(x.value), Number(y.value)];
    target.setAttribute('transform', `translate(${cx - HALF[0]} ${cy - HALF[1]})`);
    const text = `“1 chair located ${calculatePosition([cx - HALF[0], cy - HALF[1], cx + HALF[0], cy + HALF[1]], WIDTH, HEIGHT)}.”`;
    if (phrase.textContent !== text) phrase.textContent = text;
    x.setAttribute('aria-valuetext', `${cx} of ${WIDTH}, ${place(cx, WIDTH / 3, ['left', 'middle', 'right'])}`);
    y.setAttribute('aria-valuetext', `${cy} of ${HEIGHT}, ${place(cy, HEIGHT / 3, ['top', 'middle', 'bottom'])}`);
    working.textContent = `The centre of the box is ${cx} of ${WIDTH} across and ${cy} of ${HEIGHT} down. `
      + `The boundaries are at ${WIDTH / 3} and ${(2 * WIDTH) / 3} across, and at ${HEIGHT / 3} and ${(2 * HEIGHT) / 3} down. A centre exactly on a boundary counts as the middle.`;
  }

  x.addEventListener('input', draw);
  y.addEventListener('input', draw);

  bounds.addEventListener('click', () => {
    const on = bounds.getAttribute('aria-pressed') !== 'true';
    bounds.setAttribute('aria-pressed', String(on));
    svg.classList.toggle('show-bounds', on);
    working.hidden = !on;
  });

  find('reset').addEventListener('click', () => {
    [x.value, y.value] = start;
    if (bounds.getAttribute('aria-pressed') === 'true') bounds.click();
    draw();
  });

  // Dragging: the box follows the pointer in steps of 10, as the sliders do.
  let grip = null;
  const at = (event) => {
    const r = svg.getBoundingClientRect();
    return [((event.clientX - r.left) / r.width) * WIDTH, ((event.clientY - r.top) / r.height) * HEIGHT];
  };
  target.addEventListener('pointerdown', (event) => {
    const [px, py] = at(event);
    grip = [px - x.value, py - y.value];
    target.setPointerCapture(event.pointerId);
    event.preventDefault();
  });
  target.addEventListener('pointermove', (event) => {
    if (!grip) return;
    const [px, py] = at(event);
    x.value = px - grip[0];
    y.value = py - grip[1];
    draw();
  });
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) target.addEventListener(name, () => { grip = null; });

  draw();
}
