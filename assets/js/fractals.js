// The fractal demo: click the canvas, and the pattern grows level by level from that point.
import { patterns } from './fractal-model.js';

const NAMES = { triangles: 'triangles', tree: 'lines', squares: 'squares' };
const CHUNK = 6000; // shapes drawn in one frame, so that a large tree does not block the page

function start(figure) {
  const find = (key) => figure.querySelector(`[data-${key}]`);
  const canvas = figure.querySelector('canvas');
  const context = canvas.getContext('2d');
  const [size, status] = [find('size'), find('status')];
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let drawings = [];
  let waiting = []; // pieces still to draw: [shapes, colours]
  let frame = 0;

  // As in the original: a random colour at 80%, on a brush at 50%.
  const colour = () => `rgba(${[0, 0, 0].map(() => Math.floor(256 * Math.random())).join(' ')} / 80%)`;

  function stroke(shape, closed, shift) {
    context.beginPath();
    context.moveTo(shape[0] + shift, shape[1]);
    for (let i = 2; i < shape.length; i += 2) context.lineTo(shape[i] + shift, shape[i + 1]);
    if (closed) context.closePath();
    context.stroke();
  }

  function step() {
    let room = still.matches ? Infinity : CHUNK;
    while (waiting.length && room > 0) {
      const { shapes, from, closed, colours, shift } = waiting[0];
      const to = Math.min(shapes.length, from + room);
      for (let i = from; i < to; i += 1) { context.strokeStyle = colours[i] ?? colours[0]; stroke(shapes[i], closed, shift); }
      room = to === shapes.length && !still.matches ? 0 : room - (to - from); // one level at most in a frame
      if (to === shapes.length) waiting.shift(); else waiting[0].from = to;
    }
    frame = waiting.length ? setTimeout(() => requestAnimationFrame(step), 60) : 0;
  }

  // On a canvas of another width, a drawing moves with it and stays in view.
  const add = ({ levels, pattern, colours, x, share }) => levels.forEach((shapes, i) => waiting.push({ shapes, from: 0, closed: pattern !== 'tree', colours: colours[i], shift: share * canvas.clientWidth - x }));

  function draw(x, y) {
    const pattern = figure.querySelector('input[name="pattern"]:checked').value;
    const levels = patterns[pattern](x, y, Number(size.value));
    const one = [colour()];
    // The squares each get their own colour, the other patterns one for the whole drawing.
    const colours = levels.map((shapes) => (pattern === 'squares' ? shapes.map(colour) : one));
    const drawing = { levels, pattern, colours, x, share: x / canvas.clientWidth };
    drawings = [...drawings.slice(-11), drawing];
    add(drawing);
    if (!frame) step();
    status.textContent = `Drew ${levels.flat().length.toLocaleString('en')} ${NAMES[pattern]} in ${levels.length} levels.`;
  }

  // A new canvas size clears the canvas, so everything is drawn again at once.
  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas;
    const scale = Math.min(2, devicePixelRatio || 1);
    clearTimeout(frame);
    frame = 0;
    waiting = [];
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    context.setTransform(scale, 0, 0, scale, 0, 0);
    context.lineWidth = 2;
    context.globalAlpha = 0.5;
    drawings.forEach(add);
    if (waiting.length) step();
  }

  const anywhere = () => draw(canvas.clientWidth * (0.2 + 0.6 * Math.random()), canvas.clientHeight * (0.2 + 0.5 * Math.random()));

  canvas.addEventListener('click', (e) => draw(e.offsetX, e.offsetY));
  size.addEventListener('input', () => { find('size-out').textContent = size.value; });
  find('anywhere').addEventListener('click', anywhere);
  find('clear').addEventListener('click', () => { drawings = []; resize(); context.clearRect(0, 0, canvas.width, canvas.height); status.textContent = 'The canvas is empty.'; });

  resize();
  draw(canvas.clientWidth / 2, canvas.clientHeight * 0.14);
  let width = canvas.clientWidth;
  new ResizeObserver(() => { if (canvas.clientWidth !== width) { width = canvas.clientWidth; resize(); } }).observe(canvas);
}

if (typeof document !== 'undefined') document.querySelectorAll('[data-fractals]').forEach(start);
