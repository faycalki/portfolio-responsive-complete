// The word agent: type a word or press one, and watch the agent find it guess by guess.
import { words } from './word-list.js';
import { play, rows, verdict } from './word-solver.js';

const PAUSE = 700; // milliseconds between two guesses

// Words for the random button, picked by hand.
const picks = 'amber angle beach brain bread cloud coral focus graph guess heart horse learn lemon logic magic maple model music ocean paper piano plant prime proof quiet river robot skate smile space spike storm sugar table tiger train'.split(' ');

// The word list is a plain dictionary with some rude words in it. These are the places in the
// list of the 33 words whose game would show one of them.
export const unshown = new Set([311, 366, 558, 565, 587, 632, 656, 657, 746, 808, 822, 1269, 1345, 1419, 1432, 1681, 1982, 2009, 2050, 2197, 2210, 2255, 2256, 2257, 2259, 2265, 2266, 2267, 2268, 2694, 2727, 3183, 3210]);

function problem(word) {
  if (!/^[a-z]{5}$/.test(word)) return 'Please type five letters, a to z.';
  const place = words.indexOf(word);
  if (place < 0) return `My agent does not know “${word}”. Please try another word.`;
  if (unshown.has(place)) return `The way to “${word}” goes through a rude word in the dictionary. Please try another word.`;
  return '';
}

function start(figure) {
  const find = (name) => figure.querySelector(`[data-${name}]`);
  const input = figure.querySelector('input');
  const [out, board] = [find('out'), find('rows')];
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let timer;

  function solve(text) {
    clearTimeout(timer);
    const word = text.trim().toLowerCase();
    const wrong = problem(word);
    input.setAttribute('aria-invalid', String(Boolean(wrong)));
    if (wrong) {
      out.textContent = wrong;
      board.replaceChildren();
      return;
    }
    const turns = play(word);
    board.innerHTML = rows(turns); // letters of words in the list and numbers, nothing typed
    const waiting = still.matches ? [] : [...board.rows];
    waiting.forEach((row) => row.classList.add('agent__waiting'));
    const next = () => {
      waiting.shift()?.classList.remove('agent__waiting');
      if (waiting.length) timer = setTimeout(next, PAUSE);
      else out.textContent = verdict(turns);
    };
    if (waiting.length) out.textContent = `Looking for “${word}”`;
    next();
  }

  const pick = (word) => { input.value = word; solve(word); };
  find('form').addEventListener('submit', (e) => { e.preventDefault(); solve(input.value); });
  figure.querySelectorAll('[data-word]').forEach((button) => button.addEventListener('click', () => pick(button.dataset.word)));
  find('random').addEventListener('click', () => {
    const others = picks.filter((word) => word !== input.value);
    pick(others[Math.floor(Math.random() * others.length)]);
  });
}

if (typeof document !== 'undefined') document.querySelectorAll('[data-agent]').forEach(start);
