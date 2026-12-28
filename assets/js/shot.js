// The shot models: choose one, move the shot, read the estimate.
import { drag } from './drag.js';
import { describe, knows, models, shot, working } from './shot-model.js';

// The drawing uses ten units per foot, with the net at the top.
const CENTRE = 425;
const GOAL_LINE = 110;

// Text outside the rink that depends on the chosen model, such as its row in the scores.
function mark(id) {
  for (const e of document.querySelectorAll('[data-for-model]')) e.hidden = e.dataset.forModel !== id;
  for (const e of document.querySelectorAll('[data-auc]')) e.textContent = models[id].auc.toFixed(3);
  for (const e of document.querySelectorAll('[data-share]')) e.textContent = `${Math.round(models[id].auc * 100)}%`;
}

for (const figure of document.querySelectorAll('[data-shot]')) {
  const find = (name) => figure.querySelector(`[data-${name}]`);
  const [side, out] = [find('side'), find('out')];
  const choices = [...figure.querySelectorAll('input[type="radio"]')];
  const formula = find('formula');

  function draw() {
    const id = choices.find((c) => c.checked).value;
    const result = shot(89 - Number(out.value), Number(side.value), models[id]);
    const [cx, cy] = [CENTRE + side.value * 10, GOAL_LINE + out.value * 10];
    find('puck').setAttribute('transform', `translate(${cx} ${cy})`);
    find('line').setAttribute('d', `M${CENTRE} ${GOAL_LINE}L${cx} ${cy}`);
    const text = describe(result);
    if (find('chance').textContent !== text.chance) find('chance').textContent = text.chance;
    if (find('where').textContent !== text.where) find('where').textContent = text.where;
    side.setAttribute('aria-valuetext', side.value === '0' ? 'in line with the net' : `${Math.abs(side.value)} ft to the ${side.value < 0 ? 'left' : 'right'} of the net`);
    out.setAttribute('aria-valuetext', `${out.value} ft out from the goal line`);
    find('working').textContent = working(result);
    find('knows').textContent = knows(result.model);
    figure.dataset.shot = id;
    mark(id);
  }

  side.addEventListener('input', draw);
  out.addEventListener('input', draw);
  choices.forEach((c) => c.addEventListener('change', draw));

  formula.addEventListener('click', () => {
    const on = formula.getAttribute('aria-pressed') !== 'true';
    formula.setAttribute('aria-pressed', String(on));
    find('working').hidden = !on;
  });

  find('reset').addEventListener('click', () => {
    for (const slider of [side, out]) slider.value = slider.defaultValue;
    for (const c of choices) c.checked = c.defaultChecked;
    if (formula.getAttribute('aria-pressed') === 'true') formula.click();
    draw();
  });

  const ice = figure.querySelector('svg');
  const move = (x, y) => { side.value = (x - CENTRE) / 10; out.value = (y - GOAL_LINE) / 10; draw(); };
  let dragged = false;
  drag(ice, find('puck'),
    () => [CENTRE + side.value * 10, GOAL_LINE + out.value * 10],
    (x, y) => { dragged = true; move(x, y); });

  // A tap on the ice brings the puck there. Letting go of the puck counts as a click too, but must not move it again.
  ice.addEventListener('pointerdown', () => { dragged = false; });
  ice.addEventListener('click', (event) => {
    if (dragged || event.target.closest('[data-puck]')) return;
    const { left, top, width } = ice.getBoundingClientRect();
    const scale = ice.viewBox.baseVal.width / width;
    move((event.clientX - left) * scale, (event.clientY - top) * scale);
  });

  draw();
}
