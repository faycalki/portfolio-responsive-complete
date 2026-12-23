// Lets the pointer move something inside an SVG drawing. `get` returns its position and
// `set` receives the new one, both in the units of the drawing.
export function drag(svg, target, get, set) {
  let grip = null;
  const at = (event) => {
    const r = svg.getBoundingClientRect();
    const { width, height } = svg.viewBox.baseVal;
    return [((event.clientX - r.left) / r.width) * width, ((event.clientY - r.top) / r.height) * height];
  };
  target.addEventListener('pointerdown', (event) => {
    const [px, py] = at(event);
    const [x, y] = get();
    grip = [px - x, py - y];
    target.setPointerCapture(event.pointerId);
    event.preventDefault();
  });
  target.addEventListener('pointermove', (event) => {
    if (!grip) return;
    const [px, py] = at(event);
    set(px - grip[0], py - grip[1]);
  });
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) target.addEventListener(name, () => { grip = null; });
}
