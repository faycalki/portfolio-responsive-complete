// The guessing game: name the objects in the photo in another language.
import { ATTEMPTS, hint, languages, reveal, right, words } from './guess-model.js';
import { boxes, light, show } from './photo-boxes.js';
import { photos } from './photos.js';

// Each kind of object is asked once, with all its boxes.
export function objects(id) {
  const kinds = new Map();
  for (const { name, box } of photos[id].game.found) kinds.set(name, [...(kinds.get(name) ?? []), box]);
  return [...kinds].map(([name, places]) => ({ name, places }));
}
export const drawing = (id) => boxes(photos[id], objects(id).map((o) => o.places));
const left = (n) => `${n} attempt${n === 1 ? '' : 's'} left`;
const clue = (n, answer, revealed) => `${left(n)}. Hint: <span class="guess__hint">${hint(answer, revealed)}</span>`;
export const fields = (id, language) => objects(id).map(({ name }, i) => `<li><label for="guess-${i}">${i + 1}. ${name}</label><input id="guess-${i}" type="text" lang="${language}" autocomplete="off" autocapitalize="off" spellcheck="false" aria-describedby="guess-${i}-hint"><p id="guess-${i}-hint">${clue(ATTEMPTS, words[name][language][0], new Set())}</p></li>`).join('');

function start(figure) {
  const find = (key) => figure.querySelector(`[data-${key}]`);
  const [form, items, score, check] = [find('form'), find('items'), find('score'), find('check')];
  const value = (name) => figure.querySelector(`input[name="${name}"]:checked`).value;
  let game;

  function reset() {
    const [id, language] = [value('photo'), value('language')];
    game = objects(id).map(({ name }) => ({ name, answers: words[name][language], left: ATTEMPTS, revealed: new Set(), state: 'open' }));
    show(figure, photos[id], drawing(id));
    items.innerHTML = fields(id, language);
    items.lang = 'en';
    score.textContent = `Name ${game.length} objects in ${languages[language]}.`;
    check.hidden = false;
  }

  function play() {
    let tried = 0;
    game.forEach((object, i) => {
      const input = items.querySelector(`#guess-${i}`);
      const note = items.querySelector(`#guess-${i}-hint`);
      if (object.state !== 'open' || !input.value.trim()) return;
      tried += 1;
      if (right(input.value, object.answers)) object.state = 'right';
      else {
        object.left -= 1;
        object.revealed = reveal(object.answers[0], object.revealed);
        if (!object.left) object.state = 'missed';
      }
      if (object.state === 'open') { note.innerHTML = clue(object.left, object.answers[0], object.revealed); input.value = ''; return; }
      note.className = 'guess__done';
      note.textContent = object.state === 'right' ? `Correct: ${object.answers[0]}` : `The answer is ${object.answers[0]}.`;
      input.readOnly = true;
    });
    const [correct, open] = ['right', 'open'].map((state) => game.filter((object) => object.state === state).length);
    if (!tried) score.textContent = 'Type at least one answer first.';
    else if (open) score.textContent = `${correct} of ${game.length} correct. ${open} still open.`;
    else score.textContent = correct === game.length ? 'You named every object. Well done!' : `The game is over. You named ${correct} of ${game.length}.`;
    check.hidden = !open;
    const next = game.findIndex((object) => object.state === 'open');
    (next < 0 ? find('again') : items.querySelector(`#guess-${next}`)).focus();
  }

  form.addEventListener('submit', (e) => { e.preventDefault(); play(); });
  form.addEventListener('focusin', (e) => { const n = e.target.id?.match(/^guess-(\d+)$/); light(figure, n ? n[1] : -1); });
  figure.querySelectorAll('input[type="radio"]').forEach((input) => input.addEventListener('change', reset));
  find('again').addEventListener('click', () => { reset(); items.querySelector('input').focus(); });
  reset();
}

if (typeof document !== 'undefined') document.querySelectorAll('[data-guess]').forEach(start);
