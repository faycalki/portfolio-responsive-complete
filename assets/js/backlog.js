// The delivery example: choose what is known, read the posterior, see where it comes from.
import { posterior } from './posterior.js';

const nodes = { unknown: 'Not known yet', late: 'Yes', onTime: 'No' };

for (const figure of document.querySelectorAll('[data-backlog]')) {
  const radios = [...figure.querySelectorAll('input[name="delivery"]')];

  function draw() {
    const state = radios.find((r) => r.checked).value;
    const share = `${(posterior(state).value * 100).toFixed(1)}%`;
    figure.querySelector('[data-posterior]').textContent = share;
    figure.querySelector('[data-bar]').style.width = share;
    figure.querySelector('[data-delivery]').textContent = nodes[state];
    for (const part of figure.querySelectorAll('[data-when]')) part.hidden = part.dataset.when !== state;
  }
  radios.forEach((r) => r.addEventListener('change', draw));
  // A browser may restore an earlier choice when the visitor comes back.
  addEventListener('pageshow', draw);

  const keys = [...figure.querySelectorAll('[data-link-key]')];
  let pinned = '';
  const light = (name) => {
    for (const part of figure.querySelectorAll('[data-link]')) part.classList.toggle('lit', part.dataset.link === name);
  };
  for (const key of keys) {
    const name = key.dataset.linkKey;
    key.addEventListener('click', () => {
      pinned = pinned === name ? '' : name;
      keys.forEach((k) => k.setAttribute('aria-pressed', String(k.dataset.linkKey === pinned)));
      light(pinned);
    });
    key.addEventListener('pointerenter', () => light(name));
    key.addEventListener('pointerleave', () => light(pinned));
  }
  for (const part of figure.querySelectorAll('[data-link]')) {
    part.addEventListener('pointerenter', () => light(part.dataset.link));
    part.addEventListener('pointerleave', () => light(pinned));
  }
}
