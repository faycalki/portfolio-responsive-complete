// A photo with numbered boxes over it, for the room scanner and the guessing game.
export function boxes(photo, groups, zones = false) {
  const { width: w, height: h } = photo;
  const thirds = zones ? `<path class="zone" d="M${w / 3} 0V${h}M${(2 * w) / 3} 0V${h}M0 ${h / 3}H${w}M0 ${(2 * h) / 3}H${w}"/>` : '';
  // The number sits on the top left corner, inside the photo. The first box of each group always has
  // one, and the others only where it would not cover another number.
  const spot = ([x, y]) => [Math.max(28, Math.min(w - 28, x)), Math.max(28, y)];
  const taken = groups.map((group) => spot(group[0]));
  const shapes = groups.map((group, i) => `<g data-group="${i}">${group.map((box, n) => {
    const [l, t, r, b] = [Math.max(5, box[0]), Math.max(5, box[1]), Math.min(w - 5, box[2]), Math.min(h - 5, box[3])];
    const side = `x="${l}" y="${t}" width="${r - l}" height="${b - t}"`;
    const [cx, cy] = spot(box);
    const outline = `<rect ${side}/><rect ${side}/>`;
    if (n && taken.some(([x, y]) => Math.hypot(x - cx, y - cy) < 54)) return outline;
    if (n) taken.push([cx, cy]);
    return `${outline}<circle cx="${cx}" cy="${cy}" r="24"/><text x="${cx}" y="${cy + 10}">${i + 1}</text>`;
  }).join('')}</g>`).join('');
  return `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true">${thirds}${shapes}</svg>`;
}

export const credit = ({ author, source }) => `Photo: <a href="${source}">${author.replace(/&/g, '&amp;')}</a>, <a href="https://creativecommons.org/licenses/by/2.0/">CC BY 2.0</a>, resized.`;

export function show(figure, photo, svg) {
  const holder = figure.querySelector('[data-photo]');
  const img = holder.querySelector('img');
  holder.classList.toggle('photo--tall', photo.height > photo.width);
  if (!img.src.endsWith(`/${photo.file}`)) {
    img.width = photo.width;
    img.height = photo.height;
    img.src = img.src.replace(/[^/]+$/, photo.file);
    img.alt = photo.alt;
  }
  holder.querySelector('svg')?.remove();
  holder.insertAdjacentHTML('beforeend', svg);
  figure.querySelector('[data-credit]').innerHTML = credit(photo);
}

export const light = (figure, group) => figure.querySelectorAll('[data-group]').forEach((g) => g.classList.toggle('is-on', g.dataset.group === String(group)));
