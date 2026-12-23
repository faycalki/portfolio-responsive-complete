// The figures of the word solver page. The game is written out before any script runs, and
// the charts are drawn from the recorded results of the original program.
import { play, rows, verdict } from '../../assets/js/word-solver.js';
import { words } from '../../assets/js/word-list.js';
import { esc } from './html.mjs';
import { bars } from './parts.mjs';

const first = 'spike';
const tries = ['spike', 'proof', 'model', 'wines'];

const board = (turns) => `<div class="table-wrap"><table class="game">
    <thead><tr><th scope="col">Guess</th><th scope="col" class="num">Words left</th><th scope="col" class="num">Expected gain</th><th scope="col" class="left">Uncertainty</th></tr></thead>
    <tbody data-rows>${rows(turns)}</tbody>
  </table></div>`;
const key = '<p class="keys keys--tiles" aria-hidden="true"><span><span class="tile tile--yes">a</span> in place</span> <span><span class="tile tile--near">a</span> in another place</span> <span><span class="tile tile--no">a</span> not in the word</span></p>';

export function wordGame(c) {
  const turns = play(first);
  const caption = 'My solver, moved to JavaScript for this page. Each row shows the state before the guess, with gain and uncertainty in bits.';
  c.figures?.push({ id: 'try', caption: `Type a five-letter word and watch the solver find it. ${caption}`, alt: '' });
  return `<figure class="words" id="try" data-words>
  <form class="js-only" data-form>
    <label for="word">A five-letter word for the solver to find</label>
    <div class="words__ask"><input id="word" type="text" name="word" value="${first}" maxlength="5" autocomplete="off" autocapitalize="off" spellcheck="false"> <button type="submit">Find it</button></div>
    <p class="keys">Or try ${tries.map((w) => `<button type="button" data-word="${w}">${w}</button>`).join(' ')}</p>
  </form>
  <p class="words__out"><output aria-live="polite" data-out>${esc(verdict(turns))}</output></p>
  ${board(turns)}
  ${key}
  <figcaption>${esc(caption)} It knows ${words.length.toLocaleString('en')} words.</figcaption>
</figure>`;
}

// One finished game as a still picture, for the home page.
export function wordStill() {
  const turns = play(first);
  return `<figure class="words words--still">
  <p class="words__out">${esc(verdict(turns))}</p>
  ${board(turns)}
  ${key}
  <figcaption>A game played by my solver. Gain and uncertainty are in bits: one bit halves the list of words.</figcaption>
</figure>`;
}

const pct = (v) => `${(v * 100).toFixed(1)}%`;

export function guessChart(c, { solver, random }) {
  const most = Math.max(...Object.keys(solver.by_guesses), ...Object.keys(random.by_guesses));
  const turns = Array.from({ length: most }, (_, i) => i + 1);
  const share = (who, t) => (who.by_guesses[t] ?? 0) / who.games;
  const top = 0.4;
  const height = (v) => `${(100 * v / top).toFixed(2)}%`;
  const caption = `Share of games by the number of guesses. The solver played each of its ${solver.games.toLocaleString('en')} words once. The comparison played each word four times.`;
  const label = `Column chart. The solver needs three or four guesses in ${pct(share(solver, 3) + share(solver, 4))} of its games and ${solver.mean.toFixed(2)} on average. Guessing any word that still fits needs ${random.mean.toFixed(2)} on average.`;
  c.figures?.push({ id: 'guesses', caption, alt: label });
  return `<figure class="chart" id="guesses">
  <ul class="legend"><li><i class="mine"></i>My solver, ${solver.mean.toFixed(2)} guesses on average</li><li><i class="base"></i>Any word that still fits, ${random.mean.toFixed(2)} on average</li></ul>
  <div class="cols" role="img" aria-label="${esc(label)}">
    ${[0.4, 0.3, 0.2, 0.1, 0].map((v) => `<span class="grid" style="bottom:${height(v)}"><b>${v * 100}%</b></span>`).join('')}
    ${turns.map((t) => `<div class="col"><i class="mine" style="height:${height(share(solver, t))}"></i><i class="base" style="height:${height(share(random, t))}"></i><span class="tip"><b>${pct(share(solver, t))}</b> my solver<br><b>${pct(share(random, t))}</b> any word that fits</span></div>`).join('')}
  </div>
  <div class="cols__axis" aria-hidden="true">${turns.map((t) => `<span>${t}</span>`).join('')}</div>
  <p class="cols__name" aria-hidden="true">Guesses needed</p>
  <figcaption>${esc(caption)}</figcaption>
  <details class="static"><summary>The numbers</summary>
  <div class="table-wrap"><table><thead><tr><th scope="col">Guesses</th><th scope="col" class="num">My solver</th><th scope="col" class="num">Any word that fits</th></tr></thead><tbody>
  ${turns.map((t) => `<tr><th scope="row">${t}</th><td class="num">${pct(share(solver, t))}</td><td class="num">${pct(share(random, t))}</td></tr>`).join('')}
  </tbody></table></div></details>
</figure>`;
}

export function openerChart(c, openers) {
  const list = Object.entries(openers);
  const notes = { 0: 'the best first guess', 5: 'the middle of the list', [list.length - 1]: 'the worst first guess' };
  return bars(c, {
    id: 'openers', label: 'Expected gain of a first guess', head: ['Word', 'Bits'], max: list[0][1], digits: 2,
    rows: list.map(([name, value], i) => ({ name, value, note: notes[i], mine: i === 0, gap: i === 5 || i === 6 })),
    caption: 'Expected gain of a first guess, in bits: the five best words, the one in the middle and the three worst.',
  });
}
