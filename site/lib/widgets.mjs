// The two interactive examples, written so that they read correctly before any script runs.
import { calculatePosition } from '../../assets/js/position.js';
import { inputs, posterior } from '../../assets/js/posterior.js';
import { describe, knows, models, shot as estimate, working as sum } from '../../assets/js/shot-model.js';
import { esc } from './html.mjs';
import { formula } from './tex.mjs';

const W = 1200;
const H = 900;
const BOX = [200, 260];

const chair = `
        <path class="thing" d="M58 26h84l-6 112H64zM52 138h96l10 26H42zM50 164v78M150 164v78M66 164v58M134 164v58M70 60h62M68 92h66"/>`;

export function scanner(c) {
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
  <figcaption>${esc(caption)}</figcaption>
  <details class="static"><summary>All nine phrases</summary>
  <div class="table-wrap"><table><thead><tr><th scope="col">Centre of the box</th><th scope="col">Phrase</th></tr></thead><tbody>
  ${nine.map((p, i) => `<tr><th scope="row">${['Top', 'Middle', 'Bottom'][Math.floor(i / 3)]} ${['left', 'middle', 'right'][i % 3]}</th><td>${esc(p)}</td></tr>`).join('')}
  </tbody></table></div></details>
</figure>`;
}

// The attacking end of a rink, ten units per foot, with the net at the top.
const rink = `<g class="rink">
        <path d="M0 640V280A280 280 0 0 1 280 0H570A280 280 0 0 1 850 280V640"/>
        <path d="M57 110H793M365 110A60 60 0 0 0 485 110M395 110V77H455V110"/>
        <circle cx="205" cy="310" r="150"/><circle cx="645" cy="310" r="150"/>
        <circle class="dot" cx="205" cy="310" r="9"/><circle class="dot" cx="645" cy="310" r="9"/>
      </g>`;

export function shot(c, { full = false } = {}) {
  const [side, out] = [10, 19];
  const [cx, cy] = [425 + side * 10, 110 + out * 10];
  const result = estimate(89 - out, side);
  const text = describe(result);
  const intro = 'One of my three baseline models, with a shot you place.';
  const scores = 'ROC AUC is for the 2023-24 regular season, which none of the three had seen.';
  c.figures?.push({ id: 'shot', caption: `Choose a model that knows the distance, the angle or both, move a hockey shot on the rink and read the chance of a goal. ${intro} ${scores}`, alt: '' });
  const angles = [0, 30, 60];
  const at = (distance, angle, model) => {
    const r = (angle * Math.PI) / 180;
    return describe(estimate(89 - distance * Math.cos(r), distance * Math.sin(r), model)).chance;
  };
  return `<figure class="shot" id="shot" data-shot="both">
  <fieldset class="shot__models js-only"><legend>Model</legend>
    ${Object.entries(models).map(([id, m]) => `<label><input type="radio" name="shot-model" value="${id}"${m === result.model ? ' checked' : ''}> <span>${m.name} <span class="shot__auc">ROC AUC ${m.auc.toFixed(3)}</span></span></label>`).join('\n    ')}
  </fieldset>
  <div class="shot__view">
    <svg viewBox="0 0 850 640" role="img" aria-label="The attacking end of a hockey rink seen from above. A line joins the shot to the net.">
      ${rink}
      <path class="axis" d="M425 110V640"/>
      <path class="aim" d="M425 110L${cx} ${cy}" data-line/>
      <g class="target" data-puck transform="translate(${cx} ${cy})">
        <circle class="grab" r="62"/>
        <g class="tag"><circle r="27"/><text y="12" text-anchor="middle">1</text></g>
      </g>
    </svg>
  </div>
  <p class="shot__out"><span class="n" aria-hidden="true">1</span><output aria-live="polite"><b data-chance>${text.chance}</b> <span>chance of a goal <span class="shot__where" data-where>${text.where}</span></span></output></p>
  <div class="controls js-only">
    <label>Side to side <input type="range" min="-36" max="36" step="1" value="${side}" data-side></label>
    <label>Out from the goal line <input type="range" min="1" max="50" step="1" value="${out}" data-out></label>
    <div class="buttons"><button type="button" data-formula aria-pressed="false">Show the sum</button> <button type="button" data-reset>Reset</button></div>
  </div>
  <p class="working" data-working hidden>${sum(result)}</p>
  <figcaption>${intro} <span data-knows>${knows(result.model)}</span> <span class="js-only">${scores}</span>${full ? ' Of all the shots in the data, 9.7% were goals.' : ` <a href="${c.u('projects/nhl-expected-goals/#limits')}">What they miss</a>.`}</figcaption>
  ${full ? `<details class="static"><summary>Estimates by distance and angle</summary>
  <div class="table-wrap"><table><caption>All models at a few places. The last column and the last row are the two models with one input.</caption><thead><tr><th scope="col">Distance</th>${angles.map((a) => `<th scope="col" class="num">${a ? `${a}°` : 'Straight on'}</th>`).join('')}<th scope="col" class="num">Distance only</th></tr></thead><tbody>
  ${[10, 20, 30, 40, 50].map((d) => `<tr><th scope="row">${d} ft</th>${angles.map((a) => `<td class="num">${at(d, a)}</td>`).join('')}<td class="num">${at(d, 0, models.distance)}</td></tr>`).join('')}
  <tr><th scope="row">Angle only</th>${angles.map((a) => `<td class="num">${at(20, a, models.angle)}</td>`).join('')}<td></td></tr>
  </tbody></table></div></details>` : ''}
</figure>`;
}

// The delivery example as a still picture, for the home page.
export function chainStill(c) {
  return `<figure class="chain chain--still">
  <div class="chain__row">
    <div class="node"><b>Backlog</b><span>To be estimated</span></div>
    <span class="arrow" aria-hidden="true"></span>
    <div class="node node--missing"><b>Late dispatch</b><span>Record missing</span></div>
    <span class="arrow" aria-hidden="true"></span>
    <div class="node"><b>Late delivery</b><span>Yes</span></div>
    <div class="posterior"><p><span>Chance of a backlog</span> <b>${pct(posterior('late').value)}</b></p></div>
  </div>
  <figcaption>A made-up example that my code solves. The estimate is ${pct(posterior('unknown').value)} before anything is known about the delivery.</figcaption>
</figure>`;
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
