// The five proofs that can be played with, written so that they read correctly before any script runs.
import * as m from '../../assets/js/play-model.js';
import { esc } from './html.mjs';

const table = (summary, head, rows, open = false) => `<details class="static"${open ? ' open' : ''}><summary>${summary}</summary>
  <div class="table-wrap"><table><thead><tr>${head.map((h, i) => `<th scope="col"${i ? ' class="num"' : ''}>${h}</th>`).join('')}</tr></thead><tbody>
  ${rows.map(([first, ...rest]) => `<tr><th scope="row">${first}</th>${rest.map((v) => `<td class="num">${v}</td>`).join('')}</tr>`).join('\n  ')}
  </tbody></table></div></details>`;

const times = (n) => (n === 1 ? '1 shuffle' : `${n} shuffles`);

export function shuffleFigure(c) {
  const sizes = [8, 10, 16, 32, 52];
  const caption = 'Try the shuffle on other decks. A marked card is in its first place.';
  c.figures?.push({ id: 'play', caption: `Shuffle a deck of cards perfectly and see when the first order comes back. ${caption}`, alt: '' });
  const rows = [m.deck(8)];
  while (rows.length < 4) rows.push(m.shuffle(rows.at(-1)));
  return `<figure class="play play--cards" id="play" data-play="shuffle">
  <ol class="cards" data-cards aria-label="The deck, from top to bottom">${m.deck(8).map((n) => `<li class="home">${n}</li>`).join('')}</ol>
  <p class="play__out"><output aria-live="polite" data-out>8 cards, not shuffled yet. They need ${times(m.shufflesNeeded(8))}.</output></p>
  <div class="controls controls--row js-only">
    <div class="buttons"><button type="button" data-shuffle>Shuffle once</button> <button type="button" data-reset>Start again</button></div>
    <label>Cards in the deck <select data-size>${sizes.map((n) => `<option value="${n}"${n === 8 ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
  </div>
  <figcaption>${caption}</figcaption>
  ${table('All three shuffles of eight cards', ['After', ...m.deck(8).map((n) => `Place ${n}`)], rows.map((r, i) => [i ? times(i) : 'Start', ...r]))}
</figure>`;
}

const grid = (board, label) => `<svg viewBox="0 0 96 96" role="img" aria-label="${esc(label)}"><path class="cells" d="M1 1H95V95H1ZM32.3 1V95M63.6 1V95M1 32.3H95M1 63.6H95"/>${board.map((t, i) => (t ? `<text x="${16.6 + 31.3 * (i % 3)}" y="${23.5 + 31.3 * Math.floor(i / 3)}" text-anchor="middle">${t}</text>` : '')).join('')}</svg>`;
const spoken = (board) => [0, 3, 6].map((i) => board.slice(i, i + 3).map((t) => t || 'empty').join(', ')).join('; ');

export function puzzleFigure(c) {
  const routes = Object.fromEntries(m.targets.map((t) => [t.id, m.passesTest(t.board) ? m.route(m.solved, t.board) : null]));
  const verdict = (t) => (routes[t.id] ? `Can be reached in ${routes[t.id].length} moves` : 'Cannot be reached');
  const caption = 'Press a tile beside the empty square to move it. Every move changes both counts from even to odd or back, so they always agree. In the first position they differ: one swap, no steps.';
  c.figures?.push({ id: 'play', caption: `Play a 3 × 3 sliding puzzle and watch the number of swaps and the empty square stay in step. ${caption}`, alt: '' });
  return `<figure class="play play--puzzle" id="play" data-play="puzzle">
  <ul class="goals">
    ${m.targets.map((t) => `<li><p><b>${t.name}</b></p>${grid(t.board, `${t.name} position: ${spoken(t.board)}`)}<p>${verdict(t)}</p>${routes[t.id] ? `<p class="js-only"><button type="button" data-solve="${routes[t.id].join('')}" data-name="${t.name.toLowerCase()}">Show the moves</button></p>` : ''}</li>`).join('\n    ')}
  </ul>
  <div class="js-only play__board">
    <div class="board" data-board role="group" aria-label="The puzzle">${m.solved.map((t, i) => `<button type="button" data-cell="${i}"${t ? '' : ' aria-disabled="true"'}>${t || '<span class="sr">Empty</span>'}</button>`).join('')}</div>
    <div>
      <p class="play__out"><output aria-live="polite" data-out>No moves yet.</output></p>
      <dl class="parity"><div><dt>Swaps from the start</dt><dd data-swaps>even</dd></div><div><dt>Steps back to the corner</dt><dd data-steps>0, even</dd></div></dl>
      <p><button type="button" data-reset>Start again</button></p>
    </div>
  </div>
  <figcaption>${caption}</figcaption>
</figure>`;
}

const { X, Y, linePath, circleParts, circleText } = m;
const r1 = m.round1;

export function tangentFigure(c) {
  const [p, q] = [7, 8];
  const lines = m.tangents(p, q);
  const text = m.tangentText(p, q);
  const caption = 'The curve and the point of the exercise, redrawn from the graph in my notes. Move the point: above the curve there is no tangent, on it there is one.';
  c.figures?.push({ id: 'play', caption: `Move a point and see its tangent lines to the parabola. ${caption}`, alt: '' });
  const xs = Array.from({ length: 65 }, (_, i) => -1.25 + i / 4);
  const others = [[0, 1], [6, 12], [6, 20], [12, 6]];
  return `<figure class="play play--tangent" id="play" data-play="tangent">
  <div class="play__view">
    <svg viewBox="0 0 800 600" role="img" aria-label="A parabola, a point below it and the two lines through the point that touch the parabola">
      <path class="axes" d="M${X(0)} 0V600M0 ${Y(0)}H800"/>
      <g class="ticks">${[5, 10].map((x) => `<text x="${X(x)}" y="${Y(0) - 10}" text-anchor="middle">${x}</text>`).join('')}${[10, 20, 30, 40].map((y) => `<text x="${X(0) - 12}" y="${Y(y) + 7}" text-anchor="end">${y}</text>`).join('')}</g>
      <path class="curve" d="M${xs.map((x) => `${r1(X(x))} ${r1(Y(m.curve(x)))}`).join('L')}"/>
      ${[0, 1].map((i) => `<path class="aim" d="${linePath(lines[i])}" data-line/><circle class="touch" cx="${X(lines[i].x)}" cy="${Y(lines[i].y)}" r="9" data-touch/>`).join('\n      ')}
      <g class="target" data-point transform="translate(${X(p)} ${Y(q)})"><circle class="grab" r="52"/><g class="tag"><circle r="22"/><text y="11" text-anchor="middle">1</text></g></g>
    </svg>
  </div>
  <p class="play__out"><span class="n" aria-hidden="true">1</span> <output aria-live="polite"><b data-count>${text.count}</b> <span>from <span data-where>(${p}, ${q})</span>: <span data-lines>${text.lines}</span></span></output></p>
  <div class="controls js-only">
    <label>Left to right <input type="range" min="0" max="14" step="0.5" value="${p}" data-x></label>
    <label>Down to up <input type="range" min="0" max="40" step="0.5" value="${q}" data-y></label>
    <div class="buttons"><button type="button" data-reset>Back to (7, 8)</button></div>
  </div>
  <figcaption>${caption}</figcaption>
  <details class="static"><summary>Other points</summary><ul>${others.map(([a, b]) => { const t = m.tangentText(a, b); return `<li>(${a}, ${b}): ${t.count.toLowerCase()}${m.tangents(a, b).length ? `, ${t.lines}` : ''}.</li>`; }).join('')}</ul></details>
</figure>`;
}

export function circleFigure(c) {
  const n = 6;
  const p = circleParts(n);
  const caption = 'The marked lines belong to the newest point. The points are spaced unevenly, so that no three lines cross in one place.';
  c.figures?.push({ id: 'play', caption: `Add points to a circle and count the regions between the lines. ${caption}`, alt: '' });
  return `<figure class="play play--circle" id="play" data-play="circle">
  <div class="play__view">
    <svg viewBox="-215 -215 430 430" role="img" aria-label="A circle with every pair of points on it joined by a line">
      <circle class="rim" r="${m.R}"/><path class="old" d="${p.old}" data-old/><path class="aim" d="${p.last}" data-last/>
      <g class="dots" data-dots>${p.dots}</g><g class="points" data-points>${p.points}</g>
    </svg>
  </div>
  <p class="play__out"><output aria-live="polite"><b data-regions>${m.counts(n).regions}</b> <span>regions <span class="shot__where" data-text>${circleText(n)}</span></span></output></p>
  <div class="controls js-only"><label>Points on the circle <input type="range" min="2" max="8" step="1" value="${n}" data-n></label></div>
  <figcaption>${caption}</figcaption>
  ${table('Counts for 2 to 8 points', ['Points', 'Lines', 'Crossings', 'Regions', 'If it kept doubling'], [2, 3, 4, 5, 6, 7, 8].map((i) => { const k = m.counts(i); return [i, k.lines, k.crossings, k.regions, k.doubled]; }))}
</figure>`;
}

const meetings = [[0, 1], [0, 2], [1, 2], [0, 0], [1, 1], [2, 2]];
export const meetingName = ([a, b]) => (a === b ? `Two ${m.colours[a]}` : `${m.colours[a][0].toUpperCase()}${m.colours[a].slice(1)} and ${m.colours[b]}`);

export function salamanderFigure(c) {
  const caption = 'Let any two meet, as often as you like. The three remainders change places, but they are always 0, 1 and 2.';
  c.figures?.push({ id: 'play', caption: `Let coloured salamanders meet and watch the remainders after division by 3. ${caption}`, alt: '' });
  return `<figure class="play play--island" id="play" data-play="salamanders">
  <div class="table-wrap"><table><thead><tr><th scope="col">Colour</th><th scope="col" class="num">Salamanders</th><th scope="col" class="num">Remainder after division by 3</th></tr></thead><tbody>
  ${m.colours.map((name, i) => `<tr><th scope="row">${name[0].toUpperCase()}${name.slice(1)}</th><td class="num" data-amount>${m.start[i]}</td><td class="num"><b class="remainder" data-remainder>${m.start[i] % 3}</b></td></tr>`).join('\n  ')}
  </tbody></table></div>
  <p class="play__out"><output aria-live="polite" data-out>Nobody has met yet.</output></p>
  <div class="controls controls--row js-only"><div class="buttons" role="group" aria-label="Let two meet">${meetings.map((p) => `<button type="button" data-meet="${p.join('')}">${meetingName(p)}</button>`).join(' ')}</div>
  <div class="buttons"><button type="button" data-many>100 random meetings</button> <button type="button" data-reset>Start again</button></div></div>
  <figcaption>${caption}</figcaption>
</figure>`;
}
