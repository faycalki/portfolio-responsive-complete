// Runs on every page: colour theme and copy buttons. Nothing is recorded or sent.
const root = document.documentElement;

const toggle = document.querySelector('[data-theme-toggle]');
const paint = () => toggle?.setAttribute('aria-pressed', String(root.dataset.theme === 'dark'));
toggle?.addEventListener('click', () => {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem('theme', root.dataset.theme); } catch { /* storage is blocked */ }
  paint();
});
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
  let saved = null;
  try { saved = localStorage.getItem('theme'); } catch { /* storage is blocked */ }
  if (!saved) { root.dataset.theme = e.matches ? 'dark' : 'light'; paint(); }
});
paint();

const live = document.createElement('p');
live.className = 'sr';
live.setAttribute('role', 'status');
document.body.append(live);

async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Older browsers, and pages opened without HTTPS.
    const area = document.createElement('textarea');
    area.value = text;
    area.className = 'sr';
    document.body.append(area);
    area.select();
    const done = document.execCommand('copy');
    area.remove();
    return done;
  }
}

document.addEventListener('click', async (event) => {
  const button = event.target.closest('[data-copy], [data-copy-from]');
  if (!button) return;
  const text = button.dataset.copy
    ?? [...document.querySelectorAll(button.dataset.copyFrom)].map((x) => x.textContent).join('\n\n');
  const label = button.dataset.label ?? button.textContent;
  button.dataset.label = label;
  const done = await copy(text);
  button.focus();
  button.textContent = done ? 'Copied' : 'Press Ctrl+C';
  live.textContent = done ? 'Copied' : 'Copying is blocked here';
  setTimeout(() => { button.textContent = label; live.textContent = ''; }, 1800);
});

// Wide formulas, tables and code scroll sideways. They take keyboard focus only when they do.
const scrollers = [...document.querySelectorAll('.display, .table-wrap, pre')];
const measure = () => {
  for (const s of scrollers) {
    if (s.scrollWidth > s.clientWidth + 1) s.tabIndex = 0; else s.removeAttribute('tabindex');
  }
};
measure();
document.fonts?.ready.then(measure);
addEventListener('resize', measure);
document.addEventListener('toggle', measure, true);
