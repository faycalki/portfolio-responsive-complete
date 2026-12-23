// The five proofs that can be played with. The rules are in play-model.js.
import * as m from './play-model.js';
import { drag } from './drag.js';

const say = (node, text) => { if (node.textContent !== text) node.textContent = text; };
const parity = (odd) => (odd ? 'odd' : 'even');
const shuffles = (n) => (n === 1 ? '1 shuffle' : `${n} shuffles`);

const play = {
  shuffle(find) {
    const size = find('size');
    let cards;
    let count;
    function draw() {
      find('cards').innerHTML = cards.map((c, i) => `<li${c === i + 1 ? ' class="home"' : ''}>${c}</li>`).join('');
      const need = m.shufflesNeeded(cards.length);
      const done = count > 0 && m.inOrder(cards);
      say(find('out'), !count ? `${cards.length} cards, not shuffled yet. They need ${shuffles(need)}.`
        : `After ${shuffles(count)}: ${done ? 'back in the first order.' : `${need - (count % need)} more to go.`}`);
    }
    const reset = () => { cards = m.deck(Number(size.value)); count = 0; draw(); };
    find('shuffle').addEventListener('click', () => { cards = m.shuffle(cards); count += 1; draw(); });
    find('reset').addEventListener('click', reset);
    size.addEventListener('change', reset);
    reset();
  },

  puzzle(find, figure) {
    const cells = [...figure.querySelectorAll('[data-cell]')];
    const solve = [...figure.querySelectorAll('[data-solve]')];
    let board = [...m.solved];
    let moves = 0;
    let timer = 0;
    function draw(message) {
      cells.forEach((cell, i) => {
        const tile = board[i];
        if (tile) cell.textContent = tile; else cell.innerHTML = '<span class="sr">Empty</span>';
        cell.setAttribute('aria-disabled', String(!m.beside(i, board.indexOf(0))));
        cell.classList.toggle('empty', !tile);
      });
      const target = m.targets.find((t) => t.board.join() === board.join());
      say(find('swaps'), parity(m.oddSwaps(board)));
      say(find('steps'), `${m.emptyDistance(board)}, ${parity(m.emptyDistance(board) % 2)}`);
      if (message !== null) say(find('out'), message || `${moves === 1 ? '1 move' : moves ? `${moves} moves` : 'No moves yet'}.${target ? ` This is the ${target.name.toLowerCase()} position.` : ''}`);
    }
    const stop = () => { clearInterval(timer); timer = 0; };
    function press(i, message) {
      const next = m.slide(board, i);
      if (!next) return;
      board = next;
      moves += 1;
      draw(message);
    }
    const reset = () => { stop(); board = [...m.solved]; moves = 0; draw(); };
    cells.forEach((cell, i) => cell.addEventListener('click', () => { stop(); press(i); }));
    find('reset').addEventListener('click', reset);
    for (const button of solve) {
      button.addEventListener('click', () => {
        reset();
        const path = [...button.dataset.solve].map(Number);
        const step = () => press(path.shift(), path.length ? null : undefined);
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) { while (path.length) step(); return; }
        say(find('out'), `Moving to the ${button.dataset.name} position.`);
        timer = setInterval(() => { step(); if (!path.length) stop(); }, 320);
      });
    }
    draw();
  },

  tangent(find, figure) {
    const [x, y] = [find('x'), find('y')];
    const first = [x.value, y.value];
    const lines = [...figure.querySelectorAll('[data-line]')];
    const touch = [...figure.querySelectorAll('[data-touch]')];
    function draw() {
      const [p, q] = [Number(x.value), Number(y.value)];
      const found = m.tangents(p, q);
      const text = m.tangentText(p, q);
      find('point').setAttribute('transform', `translate(${m.X(p)} ${m.Y(q)})`);
      lines.forEach((line, i) => {
        const t = found[i];
        line.setAttribute('d', t ? m.linePath(t) : '');
        touch[i].setAttribute('r', t ? 9 : 0);
        if (t) { touch[i].setAttribute('cx', m.round1(m.X(t.x))); touch[i].setAttribute('cy', m.round1(m.Y(t.y))); }
      });
      say(find('count'), text.count);
      say(find('where'), `(${p}, ${q})`);
      say(find('lines'), text.lines);
      x.setAttribute('aria-valuetext', `x is ${p}`);
      y.setAttribute('aria-valuetext', `y is ${q}`);
    }
    x.addEventListener('input', draw);
    y.addEventListener('input', draw);
    find('reset').addEventListener('click', () => { [x.value, y.value] = first; draw(); });
    drag(figure.querySelector('svg'), find('point'), () => [m.X(Number(x.value)), m.Y(Number(y.value))],
      (px, py) => { x.value = (px - 60) / 50; y.value = (580 - py) / 14; draw(); });
    draw();
  },

  circle(find) {
    const slider = find('n');
    function draw() {
      const n = Number(slider.value);
      const parts = m.circleParts(n);
      find('old').setAttribute('d', parts.old);
      find('last').setAttribute('d', parts.last);
      find('dots').innerHTML = parts.dots;
      find('points').innerHTML = parts.points;
      say(find('regions'), String(m.counts(n).regions));
      say(find('text'), m.circleText(n));
    }
    slider.addEventListener('input', draw);
    draw();
  },

  salamanders(find, figure) {
    const amounts = [...figure.querySelectorAll('[data-amount]')];
    const remainders = [...figure.querySelectorAll('[data-remainder]')];
    const buttons = [...figure.querySelectorAll('[data-meet]')];
    const pairs = buttons.map((b) => [...b.dataset.meet].map(Number));
    let island = [...m.start];
    let count = 0;
    function draw() {
      island.forEach((v, i) => { say(amounts[i], String(v)); say(remainders[i], String(v % 3)); });
      buttons.forEach((b, i) => b.setAttribute('aria-disabled', String(!m.meet(island, ...pairs[i]))));
      say(find('out'), count ? `${count} ${count === 1 ? 'meeting' : 'meetings'}. The remainders are ${island.map((v) => v % 3).join(', ')}.` : 'Nobody has met yet.');
    }
    const meet = (pair) => { const next = m.meet(island, ...pair); if (next) { island = next; count += 1; } };
    buttons.forEach((b, i) => b.addEventListener('click', () => { meet(pairs[i]); draw(); }));
    find('many').addEventListener('click', () => {
      for (const goal = count + 100; count < goal;) meet(pairs[Math.floor(Math.random() * pairs.length)]);
      draw();
    });
    find('reset').addEventListener('click', () => { island = [...m.start]; count = 0; draw(); });
    draw();
  },
};

for (const figure of document.querySelectorAll('[data-play]')) {
  play[figure.dataset.play]((name) => figure.querySelector(`[data-${name}]`), figure);
}
