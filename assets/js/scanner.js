// The room scanner demo: press the button, and it says what is in the photo and where.
import { photos } from './photos.js';
import { boxes, light, show } from './photo-boxes.js';
import { sentences } from './position.js';

export const scan = (id) => sentences(photos[id].scanner.found, photos[id].width, photos[id].height);
export const drawing = (id) => boxes(photos[id], scan(id).map((s) => s.boxes), true);
export const list = (id) => scan(id).map((s, i) => `<li><b aria-hidden="true">${i + 1}</b>${s.text}</li>`).join('');

const READING = 2600; // milliseconds for one sentence when there is no voice

function start(figure) {
  const find = (key) => figure.querySelector(`[data-${key}]`);
  const [said, status, button, sound] = [find('said'), find('status'), find('scan'), find('sound')];
  const speech = window.speechSynthesis;
  let run = 0;

  const chosen = () => figure.querySelector('input[name="photo"]:checked').value;
  const mark = (i) => { light(figure, i); [...said.children].forEach((li, n) => li.classList.toggle('is-on', n === i)); };

  function stop() {
    run += 1;
    speech?.cancel();
    mark(-1);
    button.textContent = 'Scan';
  }

  // Ends when the sentence was spoken, or after the reading time when there is no voice.
  const say = (text) => new Promise((resolve) => {
    if (!sound.checked || !speech) { setTimeout(resolve, READING); return; }
    const voice = new SpeechSynthesisUtterance(text);
    voice.lang = 'en';
    const silent = setTimeout(resolve, READING);
    voice.onstart = () => clearTimeout(silent);
    voice.onend = resolve;
    voice.onerror = () => { if (speech.speaking) resolve(); };
    speech.speak(voice);
  });

  async function read() {
    stop();
    const mine = run;
    const id = chosen();
    said.innerHTML = list(id);
    show(figure, photos[id], drawing(id));
    button.textContent = 'Stop';
    status.textContent = `It found ${photos[id].scanner.found.length} objects.`;
    for (const [i, sentence] of scan(id).entries()) {
      mark(i);
      await say(sentence.text);
      if (run !== mine) return;
    }
    stop();
  }

  figure.querySelectorAll('input[name="photo"]').forEach((input) => input.addEventListener('change', () => {
    stop();
    said.innerHTML = '';
    show(figure, photos[chosen()], boxes(photos[chosen()], [], true));
    status.textContent = 'Press the button to scan this room.';
  }));
  button.addEventListener('click', () => { if (button.textContent === 'Stop') stop(); else read(); });
  sound.addEventListener('change', () => { if (!sound.checked) speech?.cancel(); });
  addEventListener('pagehide', stop);
}

if (typeof document !== 'undefined') document.querySelectorAll('[data-scanner]').forEach(start);
