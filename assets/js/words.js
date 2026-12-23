// The word solver page: type a word, or press one, and the solver plays the whole game.
import { words } from './word-list.js';
import { play, rows, verdict } from './word-solver.js';

for (const figure of document.querySelectorAll('[data-words]')) {
  const input = figure.querySelector('input');
  const out = figure.querySelector('[data-out]');
  const body = figure.querySelector('[data-rows]');
  const list = new Set(words);

  function solve(text) {
    const word = text.trim().toLowerCase();
    if (!list.has(word)) {
      out.textContent = /^[a-z]{5}$/.test(word) ? `“${word}” is not one of the ${words.length.toLocaleString('en')} words it knows` : 'Please type five letters, a to z';
      body.replaceChildren();
      return;
    }
    const turns = play(word);
    out.textContent = verdict(turns);
    body.innerHTML = rows(turns);       // letters of words in the list and numbers, nothing typed
  }
  figure.querySelector('[data-form]').addEventListener('submit', (e) => { e.preventDefault(); solve(input.value); });
  figure.querySelectorAll('[data-word]').forEach((button) => button.addEventListener('click', () => {
    input.value = button.dataset.word;
    solve(input.value);
  }));
  // A browser may restore an earlier word when the visitor comes back.
  addEventListener('pageshow', () => { if (input.value !== input.defaultValue) solve(input.value); });
}
