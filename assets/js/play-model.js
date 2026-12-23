// The rules behind the five proofs that can be played with. No page code here, so the
// site builder and the tests use the same functions as the browser.

// --- Card shuffle ----------------------------------------------------------

export const deck = (n) => Array.from({ length: n }, (_, i) => i + 1);

// Cut the deck in half and interlace: 1 2 3 4 5 6 7 8 becomes 1 5 2 6 3 7 4 8.
export function shuffle(cards) {
  const half = cards.length / 2;
  return cards.map((_, i) => cards[i % 2 ? half + (i - 1) / 2 : i / 2]);
}

export const inOrder = (cards) => cards.every((c, i) => c === i + 1);

export function shufflesNeeded(n) {
  let cards = shuffle(deck(n));
  let count = 1;
  while (!inOrder(cards)) { cards = shuffle(cards); count += 1; }
  return count;
}

// --- Sliding puzzle --------------------------------------------------------

export const solved = [1, 2, 3, 4, 5, 6, 7, 8, 0];
export const targets = [
  { id: 'first', name: 'First', board: [3, 2, 1, 4, 5, 6, 7, 8, 0] },
  { id: 'second', name: 'Second', board: [1, 0, 2, 3, 4, 5, 6, 7, 8] },
  { id: 'third', name: 'Third', board: [1, 7, 2, 6, 4, 5, 3, 8, 0] },
];

export const beside = (a, b) => Math.abs((a % 3) - (b % 3)) + Math.abs(Math.floor(a / 3) - Math.floor(b / 3)) === 1;

// Slides the tile at `cell` into the empty square. Returns null when it cannot move.
export function slide(board, cell) {
  const empty = board.indexOf(0);
  if (!beside(cell, empty)) return null;
  const next = [...board];
  [next[cell], next[empty]] = [next[empty], next[cell]];
  return next;
}

// The rearrangement as cycles, leaving out the tiles that are in place. Each piece is followed by the
// one that now stands where it belongs. My program from 2021 takes a puzzle apart in the same way.
export function cycles(board) {
  const left = new Set(solved);
  const found = [];
  for (const first of solved) {
    const cycle = [];
    for (let t = first; left.delete(t); t = board[solved.indexOf(t)]) cycle.push(t);
    if (cycle.length > 1) found.push(cycle);
  }
  return found;
}
export const cycleText = (board) => cycles(board).map((c) => `(${c.map((t) => t || '□').join(' ')})`).join(' ') || 'none';

// Whether an odd number of swaps leads from the solved board to this one. A cycle of k pieces takes k − 1.
export const oddSwaps = (board) => cycles(board).filter((c) => c.length % 2 === 0).length % 2 === 1;

// How far the empty square is from its corner, in moves.
export function emptyDistance(board) {
  const at = board.indexOf(0);
  return 2 - (at % 3) + 2 - Math.floor(at / 3);
}

export const passesTest = (board) => oddSwaps(board) === (emptyDistance(board) % 2 === 1);

// Every tile that is out of place has to move at least once, so this many moves are needed.
export const outOfPlace = (board) => board.filter((t, i) => t && t !== solved[i]).length;

// Two tiles lifted out and exchanged, which no move can do.
export function exchange(board, a, b) {
  const next = [...board];
  [next[a], next[b]] = [next[b], next[a]];
  return next;
}

export function randomBoard(random = Math.random) {
  const board = [...solved];
  for (let i = 8; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [board[i], board[j]] = [board[j], board[i]];
  }
  return board;
}

// A shortest route from one board to another, as the cells to press, or null. It searches from both
// ends, one round of moves at a time, until the two searches meet.
export function route(from, to) {
  if (from.join() === to.join()) return [];
  const sides = [from, to].map((b) => ({ seen: new Map([[b.join(''), null]]), edge: [b] }));
  while (sides[0].edge.length && sides[1].edge.length) {
    const side = sides[0].edge.length <= sides[1].edge.length ? 0 : 1;
    const { seen, edge } = sides[side];
    const other = sides[1 - side].seen;
    const next = [];
    for (const board of edge) {
      const empty = board.indexOf(0);
      for (let cell = 0; cell < 9; cell += 1) {
        const moved = slide(board, cell);
        const key = moved?.join('');
        if (!moved || seen.has(key)) continue;
        // Towards the goal the tile that is pressed stands at `cell`; coming back it stands at `empty`.
        seen.set(key, [board.join(''), side ? empty : cell]);
        if (other.has(key)) return join(sides, key);
        next.push(moved);
      }
    }
    sides[side].edge = next;
  }
  return null;
}

function join([start, end], key) {
  const cells = [];
  for (let step = start.seen.get(key); step; step = start.seen.get(step[0])) cells.unshift(step[1]);
  for (let step = end.seen.get(key); step; step = end.seen.get(step[0])) cells.push(step[1]);
  return cells;
}

// What the page says about a board.
export const longest = 31;
export function judge(board) {
  const odd = oddSwaps(board);
  const steps = emptyDistance(board);
  const can = passesTest(board);
  const tiles = outOfPlace(board);
  const moves = can ? route(board, solved).length : null;
  const word = (o) => (o ? 'odd' : 'even');
  const n = (k, one) => `${k} ${one}${k === 1 ? '' : 's'}`;
  let text = `The rearrangement is ${word(odd)} and the steps of the empty square are ${word(steps % 2)}. They have to match.`;
  if (can) text = moves ? `${n(tiles, 'tile')} out of place, so at least ${n(tiles, 'move')}. The shortest solution has ${moves}.` : 'Every tile is in its place.';
  return { can, moves, tiles, title: !can ? 'Cannot be solved' : moves ? 'Can be solved' : 'Solved', text, cycles: cycleText(board), swaps: word(odd), steps: `${n(steps, 'step')}, ${word(steps % 2)}` };
}

// --- Tangent lines ---------------------------------------------------------

export const curve = (x) => x * x / 2 - 6 * x + 30;

// The lines through (p, q) that touch the curve. The discriminant is the one from the
// notes, m² + (12 − 2p)m + 2q − 24 = 0, solved for the slope m.
export function tangents(p, q) {
  const under = (p - 6) ** 2 + 24 - 2 * q;
  if (under < -1e-9) return [];
  const root = Math.sqrt(Math.max(0, under));
  const slopes = root < 1e-6 ? [p - 6] : [p - 6 + root, p - 6 - root];
  return slopes.map((m) => ({ slope: m, constant: q - m * p, x: m + 6, y: curve(m + 6) }));
}

// The drawing: 50 units across for 1 in x, 14 units up for 1 in y.
export const round1 = (v) => Number(v.toFixed(1));
export const X = (x) => 60 + x * 50;
export const Y = (y) => 580 - y * 14;
export const linePath = ({ slope, constant }) => `M${X(-2)} ${round1(Y(constant - 2 * slope))}L${X(15)} ${round1(Y(constant + 15 * slope))}`;

const decimal = (v) => String(Number(v.toFixed(2))).replace('-', '−');

export function lineText({ slope, constant }) {
  const m = Number(slope.toFixed(2));
  const b = Number(constant.toFixed(2));
  const exact = Math.abs(m - slope) < 1e-9 && Math.abs(b - constant) < 1e-9;
  const first = m === 0 ? '' : `${m === 1 ? '' : m === -1 ? '−' : decimal(m)}x`;
  const rest = b === 0 && first ? '' : `${first ? (b < 0 ? ' − ' : ' + ') : b < 0 ? '−' : ''}${decimal(Math.abs(b))}`;
  return `y ${exact ? '=' : '≈'} ${first}${rest}`;
}

export function tangentText(p, q) {
  const lines = tangents(p, q);
  if (!lines.length) return { count: 'No tangent lines', lines: 'The point is inside the curve, so every line through it except the vertical one crosses the curve twice.' };
  return {
    count: lines.length === 1 ? 'One tangent line' : 'Two tangent lines',
    lines: lines.map(lineText).join(' and '),
  };
}

// --- Regions of a circle ---------------------------------------------------

export const choose = (n, k) => {
  let v = 1;
  for (let i = 0; i < k; i += 1) v = (v * (n - i)) / (i + 1);
  return n < k ? 0 : v;
};

// Uneven angles in degrees, so that no three lines cross at one point.
export const angles = [90, 218, 338, 136, 307, 58, 255, 171];

export const counts = (n) => ({
  lines: choose(n, 2),
  crossings: choose(n, 4),
  regions: choose(n, 4) + choose(n, 2) + 1,
  doubled: 2 ** (n - 1),
});

export const onCircle = (i, r = 1) => {
  const a = (angles[i] * Math.PI) / 180;
  return [r * Math.cos(a), -r * Math.sin(a)];
};

// Every crossing of two lines between the first n points. `last` marks those on a line of the newest point.
export function crossings(n, r = 1) {
  const chords = [];
  for (let i = 0; i < n; i += 1) for (let j = i + 1; j < n; j += 1) chords.push([i, j]);
  const out = [];
  chords.forEach(([a, b], k) => {
    for (const [c, d] of chords.slice(k + 1)) {
      if (new Set([a, b, c, d]).size < 4) continue;
      const [[x1, y1], [x2, y2], [x3, y3], [x4, y4]] = [a, b, c, d].map((i) => onCircle(i, r));
      const den = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4);
      const t = ((x1 - x3) * (y3 - y4) - (y1 - y3) * (x3 - x4)) / den;
      const u = ((x1 - x3) * (y1 - y2) - (y1 - y3) * (x1 - x2)) / den;
      if (t > 0 && t < 1 && u > 0 && u < 1) out.push({ x: x1 + t * (x2 - x1), y: y1 + t * (y2 - y1), last: [a, b, c, d].includes(n - 1) });
    }
  });
  return out;
}

// The drawing for n points: older lines, lines of the newest point, crossings and points.
export const R = 200;
export function circleParts(n) {
  const at = (i) => onCircle(i, R).map(round1);
  let old = '';
  let last = '';
  for (let j = 1; j < n; j += 1) {
    for (let i = 0; i < j; i += 1) {
      const d = `M${at(i).join(' ')}L${at(j).join(' ')}`;
      if (j === n - 1) last += d; else old += d;
    }
  }
  const dot = (isNew, [cx, cy], r) => `<circle${isNew ? ' class="new"' : ''} cx="${cx}" cy="${cy}" r="${r}"/>`;
  return {
    old,
    last,
    dots: crossings(n, R).map((c) => dot(c.last, [round1(c.x), round1(c.y)], 4)).join(''),
    points: Array.from({ length: n }, (_, i) => dot(i === n - 1, at(i), 7)).join(''),
  };
}

export function circleText(n) {
  const k = counts(n);
  const some = (v, word) => `${v} ${word}${v === 1 ? '' : 's'}`;
  return `${n} points, ${some(k.lines, 'line')}, ${some(k.crossings, 'crossing')}. ${k.doubled === k.regions ? 'Doubling still works.' : `Doubling would give ${k.doubled}.`}`;
}

// --- Salamanders -----------------------------------------------------------

export const colours = ['red', 'green', 'blue'];
export const start = [15, 8, 7];

// Two salamanders meet, given by the numbers of their colours. Returns null when they cannot.
export function meet(island, a, b) {
  const next = [...island];
  next[a] -= 1;
  next[b] -= 1;
  if (Math.min(...next) < 0) return null;
  if (a === b) next.forEach((_, i) => { if (i !== a) next[i] += 1; });
  else next[3 - a - b] += 2;
  return next;
}
