// The two interactive examples, written so that they read correctly before any script runs.
import { calculatePosition } from '../../assets/js/position.js';
import { inputs, posterior } from '../../assets/js/posterior.js';
import { esc } from './html.mjs';
import { formula } from './tex.mjs';

const W = 1200;
const H = 900;
const BOX = [200, 260];

const chair = `
        <path class="thing" d="M58 26h84l-6 112H64zM52 138h96l10 26H42zM50 164v78M150 164v78M66 164v58M134 164v58M70 60h62M68 92h66"/>`;

export function scanner(c, { full = false } = {}) {
  const [x, y] = [600, 450];
  const phrase = calculatePosition([x - 100, y - 130, x + 100, y + 130], W, H);
  const caption = 'Simulation of the position rule, with a sample box. No camera, no detector, no sound.';
  c.figures?.push({ id: 'simulation', caption: `Move a detection box and read the phrase the position rule gives. ${caption}`, alt: '' });
  const sentence = `1 chair located ${phrase}.`;
  const nine = [];
  for (const cy of [150, 450, 750]) {
    for (const cx of [200, 600, 1000]) nine.push(calculatePosition([cx, cy, cx, cy], W, H));
  }
  return `<figure class="scanner" id="simulation" data-scanner>
  <div class="scanner__view">
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="A room as the camera sees it, with a chair inside a detection box">
      <path class="room" d="M0 640H1200M0 640V0M250 640V0M250 640L0 860M930 180h170v190H930zM1015 180v190M930 275h170"/>
      <g class="bounds"><path d="M400 0V900M800 0V900M0 300H1200M0 600H1200"/></g>
      <g class="target" data-target transform="translate(${x - 100} ${y - 130})">
        <rect class="grab" x="-20" y="-20" width="${BOX[0] + 40}" height="${BOX[1] + 40}"/>${chair}
        <rect class="box" width="${BOX[0]}" height="${BOX[1]}"/>
        <path class="centre" d="M100 112v36M82 130h36"/>
        <g class="tag" transform="translate(0 0)"><circle r="34"/><text y="14" text-anchor="middle">1</text></g>
      </g>
    </svg>
  </div>
  <p class="phrase"><span class="n" aria-hidden="true">1</span><output aria-live="polite" data-phrase>“${esc(sentence)}”</output></p>
  <div class="controls js-only">
    <label>Left to right <input type="range" min="100" max="1100" step="10" value="${x}" data-x></label>
    <label>Top to bottom <input type="range" min="130" max="770" step="10" value="${y}" data-y></label>
    <div class="buttons"><button type="button" data-bounds aria-pressed="false">Show boundaries</button> <button type="button" data-reset>Reset</button></div>
  </div>
  <p class="working" data-working hidden></p>
  <figcaption>${esc(caption)}${full ? '' : ` It gives a direction, not a distance: <a href="${c.u('projects/room-scanner/#distance')}">see why</a>. The published program does not pass the detector’s box to this rule yet: <a href="${c.u('projects/room-scanner/#fault')}">what is missing</a>.`}</figcaption>
  ${full ? `<details class="static"><summary>All nine phrases</summary>
  <div class="table-wrap"><table><thead><tr><th scope="col">Centre of the box</th><th scope="col">Phrase</th></tr></thead><tbody>
  ${nine.map((p, i) => `<tr><th scope="row">${['Top', 'Middle', 'Bottom'][Math.floor(i / 3)]} ${['left', 'middle', 'right'][i % 3]}</th><td>${esc(p)}</td></tr>`).join('')}
  </tbody></table></div></details>` : ''}
</figure>`;
}

// The nine regions of the picture, with the sample chair in its place.
export function thirds(c) {
  const across = ['to the left of the camera', 'in front of the camera', 'to the right of the camera'];
  const down = ['towards the top of the view', 'at the center of the view', 'towards the bottom of the view'];
  const caption = 'The position rule. The centre of the box picks one column and one row, and the two labels make the phrase.';
  return `<figure class="thirds"><div class="table-wrap"><table>
    <thead><tr><td></td>${across.map((t, i) => `<th scope="col"${i === 1 ? ' class="on"' : ''}>${t}</th>`).join('')}</tr></thead>
    <tbody>${down.map((t, r) => `<tr><th scope="row"${r === 1 ? ' class="on"' : ''}>${t}</th>${across.map((_, i) => `<td>${r === 1 && i === 1 ? `<svg viewBox="-14 -14 228 288" role="img" aria-label="The chair from the example"><rect class="box" width="200" height="260"/>${chair}</svg>` : ''}</td>`).join('')}</tr>`).join('')}</tbody>
  </table></div><figcaption>${caption}</figcaption></figure>`;
}

const pct = (v) => `${(v * 100).toFixed(1)}%`;
const round = (v) => String(Number(v.toFixed(4)));

const states = [
  { id: 'unknown', label: 'Not known yet', node: 'Not known yet' },
  { id: 'late', label: 'It arrived late', node: 'Yes' },
  { id: 'onTime', label: 'It arrived on time', node: 'No' },
];

const d = (tex) => `\\htmlData{link=dispatch}{${tex}}`;
const l = (tex) => `\\htmlData{link=delivery}{${tex}}`;
const b = (tex) => `\\htmlData{link=backlog}{${tex}}`;

function working(state) {
  const r = posterior(state);
  const cell = (key) => {
    const t = r.terms[key];
    return `${t.factors.map(round).join(' × ')} = <b>${round(t.product)}</b>`;
  };
  const given = { unknown: '', late: ', \\text{late}', onTime: ', \\text{on time}' }[state];
  const last = { unknown: '', late: `\\;${l('P(\\text{late} \\mid d)')}`, onTime: `\\;${l('P(\\text{on time} \\mid d)')}` }[state];
  return `<div data-when="${state}"${state === 'late' ? '' : ' hidden'}>
    <div class="display wide">${formula(`\\begin{aligned} & P(\\text{backlog}${given}) \\\\ & \\quad = \\sum_{${d('d')}} ${b('P(\\text{backlog})')}\\;${d('P(d \\mid \\text{backlog})')}${last} \\end{aligned}`, { display: true, trust: true })}</div>
    <div class="table-wrap"><table class="sum">
      <thead><tr><th scope="col">Dispatch state <i>d</i></th><th scope="col">With a backlog</th><th scope="col">Without a backlog</th></tr></thead>
      <tbody>
        <tr><th scope="row">Late</th><td>${cell('backlog.late')}</td><td>${cell('clear.late')}</td></tr>
        <tr><th scope="row">On time</th><td>${cell('backlog.onTime')}</td><td>${cell('clear.onTime')}</td></tr>
        <tr class="total" data-link="dispatch"><th scope="row">Added over <i>d</i></th><td><b>${round(r.backlog)}</b></td><td><b>${round(r.clear)}</b></td></tr>
      </tbody>
    </table></div>
    <p>Backlog share: ${round(r.backlog)} ÷ (${round(r.backlog)} + ${round(r.clear)}) = <b>${pct(r.value)}</b></p>
  </div>`;
}

export function backlog(c, sum) {
  const first = 'late';
  const results = Object.fromEntries(states.map((s) => [s.id, posterior(s.id).value]));
  c.figures?.push({ id: 'example', caption: 'Backlog, late dispatch and late delivery as a chain of three events. The dispatch record is missing, and the chance of a backlog changes with the delivery status.', alt: '' });
  return `<figure class="chain" id="example" data-backlog>
  <fieldset class="js-only"><legend>What do you know about the delivery?</legend>
    ${states.map((s) => `<label><input type="radio" name="delivery" value="${s.id}"${s.id === first ? ' checked' : ''}> ${s.label}</label>`).join('\n    ')}
  </fieldset>
  <div class="chain__row">
    <div class="node" data-link="backlog"><b>Backlog</b><span>To be estimated</span></div>
    <span class="arrow" aria-hidden="true"></span>
    <div class="node node--missing" data-link="dispatch"><b>Late dispatch</b><span>Record missing</span></div>
    <span class="arrow" aria-hidden="true"></span>
    <div class="node" data-link="delivery"><b>Late delivery</b><span data-delivery>${states.find((s) => s.id === first).node}</span></div>
    <div class="posterior">
      <p aria-live="polite"><span>Chance of a backlog</span> <output data-posterior>${pct(results[first])}</output></p>
      <div class="bar" aria-hidden="true"><i data-bar style="width:${(results[first] * 100).toFixed(1)}%"></i></div>
    </div>
  </div>
  <noscript><p>Before the delivery status is known, the estimate is ${pct(results.unknown)}. It rises to ${pct(results.late)} after a late delivery and falls to ${pct(results.onTime)} after one that is on time.</p></noscript>
  <details class="why" id="why"><summary>Why?</summary>
    <p>Nobody recorded whether dispatch was late, so both possibilities count. For each one, the code multiplies the probabilities along the chain. Then it adds the two results.</p>
    <p class="keys js-only">Show in the formula and the diagram:
      <button type="button" data-link-key="backlog" aria-pressed="false">Backlog</button>
      <button type="button" data-link-key="dispatch" aria-pressed="false">Dispatch</button>
      <button type="button" data-link-key="delivery" aria-pressed="false">Delivery</button></p>
    ${states.map((s) => working(s.id)).join('\n    ')}
    <p>The addition over <i>d</i> is <a href="${esc(sum)}">this line of NumPy</a>. The loop around it is described <a href="#code">below</a>.</p>
  </details>
  <figcaption>The probabilities are made up for this example: a backlog on ${pct(inputs.backlog).replace('.0', '')} of days, late dispatch on ${pct(inputs.lateDispatch.backlog).replace('.0', '')} of days with a backlog and ${pct(inputs.lateDispatch.clear).replace('.0', '')} without, late delivery after ${pct(inputs.lateDelivery.late).replace('.0', '')} of late dispatches and ${pct(inputs.lateDelivery.onTime).replace('.0', '')} of the others. These are estimates from the inputs, not a measure of accuracy.</figcaption>
</figure>`;
}
