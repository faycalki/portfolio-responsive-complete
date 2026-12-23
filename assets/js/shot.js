// The shot model: move the shot, read the estimate.
import { drag } from './drag.js';
import { describe, shot, working } from './shot-model.js';

// The drawing uses ten units per foot, with the net at the top.
const CENTRE = 425;
const GOAL_LINE = 110;

for (const figure of document.querySelectorAll('[data-shot]')) {
  const find = (name) => figure.querySelector(`[data-${name}]`);
  const [side, out] = [find('side'), find('out')];
  const formula = find('formula');
  const start = [side.value, out.value];

  function draw() {
    const result = shot(89 - Number(out.value), Number(side.value));
    const [cx, cy] = [CENTRE + side.value * 10, GOAL_LINE + out.value * 10];
    find('puck').setAttribute('transform', `translate(${cx} ${cy})`);
    find('line').setAttribute('d', `M${CENTRE} ${GOAL_LINE}L${cx} ${cy}`);
    const text = describe(result);
    if (find('chance').textContent !== text.chance) find('chance').textContent = text.chance;
    if (find('where').textContent !== text.where) find('where').textContent = text.where;
    side.setAttribute('aria-valuetext', side.value === '0' ? 'in line with the net' : `${Math.abs(side.value)} ft to the ${side.value < 0 ? 'left' : 'right'} of the net`);
    out.setAttribute('aria-valuetext', `${out.value} ft out from the goal line`);
    find('working').textContent = working(result);
  }

  side.addEventListener('input', draw);
  out.addEventListener('input', draw);

  formula.addEventListener('click', () => {
    const on = formula.getAttribute('aria-pressed') !== 'true';
    formula.setAttribute('aria-pressed', String(on));
    find('working').hidden = !on;
  });

  find('reset').addEventListener('click', () => {
    [side.value, out.value] = start;
    if (formula.getAttribute('aria-pressed') === 'true') formula.click();
    draw();
  });

  drag(figure.querySelector('svg'), find('puck'),
    () => [CENTRE + side.value * 10, GOAL_LINE + out.value * 10],
    (x, y) => { side.value = (x - CENTRE) / 10; out.value = (y - GOAL_LINE) / 10; draw(); });

  draw();
}
