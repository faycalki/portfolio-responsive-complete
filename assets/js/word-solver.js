// My word solver from 2024, moved from Python to JavaScript so that it runs on the page.
// The tests compare it with the original on every word. The clue and filter rules are
// Dr. Michael Cormier's, as in the original.
import { words } from './word-list.js';

// A capital is in the right place, a small letter is elsewhere in the word, _ is not in it.
export const clueFor = (solution, guess) => [...guess].map((l, i) => (l === solution[i] ? l.toUpperCase() : solution.includes(l) ? l : '_')).join('');

function fits(word, guess, clue) {
  for (let i = 0; i < 5; i += 1) {
    const mark = clue[i];
    if (mark === '_' ? word.includes(guess[i]) : mark === guess[i] ? word[i] === mark || !word.includes(mark) : word[i] !== guess[i]) return false;
  }
  return true;
}

// Entropy of n equally likely words. Added up term by term, as in the original, so that
// ties between guesses fall the same way.
const known = [0];
export function entropy(n) {
  if (known[n] === undefined) {
    const p = 1 / n;
    let sum = 0;
    for (let i = 0; i < n; i += 1) sum += -Math.log2(p) * p;
    known[n] = sum;
  }
  return known[n];
}

// How many bits a guess is expected to give: the entropy now, minus the average entropy left.
export function gain(guess, candidates) {
  const groups = new Map();
  for (const word of candidates) {
    const clue = clueFor(word, guess);
    groups.set(clue, (groups.get(clue) ?? 0) + 1);
  }
  let left = 0;
  for (const n of groups.values()) left += (n / candidates.length) * entropy(n);
  return entropy(candidates.length) - left;
}

export function best(candidates) {
  let [guess, bits] = ['', -Infinity];
  for (const word of candidates) {
    const g = gain(word, candidates);
    if (g > bits) [guess, bits] = [word, g];
  }
  return { guess, bits };
}

// The first guess is always the same, so it is not worked out again. A test checks it.
export const opener = { guess: 'rates', bits: 6.18042 };

export function play(target) {
  const turns = [];
  let candidates = words;
  while (candidates.length) {
    const { guess, bits } = turns.length ? best(candidates) : opener;
    const clue = clueFor(target, guess);
    const left = guess === target ? [] : candidates.filter((w) => fits(w, guess, clue));
    turns.push({ guess, clue, bits, before: candidates.length, left: left.length });
    candidates = left;
  }
  return turns;
}

// --- What the page shows ---------------------------------------------------

const count = (n) => n.toLocaleString('en');
const tile = (letter, mark) => {
  const [kind, text] = mark === '_' ? ['no', 'not in the word'] : mark === letter ? ['near', 'in another place'] : ['yes', 'in place'];
  return `<span class="tile tile--${kind}"><span aria-hidden="true">${letter}</span><span class="sr">${letter} ${text}, </span></span>`;
};

export const verdict = (turns) => `Found “${turns.at(-1).guess}” in ${turns.length} ${turns.length === 1 ? 'guess' : 'guesses'}`;

export const rows = (turns) => turns.map(({ guess, clue, bits, before }, i) => `<tr><th scope="row"><span class="sr">Guess ${i + 1}: </span><span class="tiles">${[...guess].map((l, j) => tile(l, clue[j])).join('')}</span></th><td class="num">${count(before)}</td><td class="num">${bits.toFixed(2)}</td><td class="left"><i style="width:${(100 * Math.log2(before) / Math.log2(words.length)).toFixed(1)}%"></i><span>${Math.log2(before).toFixed(1)}</span></td></tr>`).join('');
