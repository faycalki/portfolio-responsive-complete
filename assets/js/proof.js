// Proof pages: hide the annotations, open the LaTeX source or related code beside the proof.
const article = document.querySelector('[data-proof]');
const wide = matchMedia('(min-width: 60rem)');

// --- Annotations -----------------------------------------------------------

const toggle = article.querySelector('[data-annotations]');
function annotate(hidden) {
  // Keep the line being read in place while the notes around it come and go.
  const steps = [...article.querySelectorAll('.own')];
  const mark = steps.find((s) => s.getBoundingClientRect().bottom > 80);
  const before = mark?.getBoundingClientRect().top;
  article.classList.toggle('plain-view', hidden);
  toggle.textContent = hidden ? 'Show annotations' : 'Hide annotations';
  if (mark && scrollY > 0) scrollBy({ top: mark.getBoundingClientRect().top - before, behavior: 'instant' });
}
toggle.removeAttribute('aria-pressed');
toggle.addEventListener('click', () => {
  const hidden = !article.classList.contains('plain-view');
  annotate(hidden);
  try { localStorage.setItem('annotations', hidden ? 'hidden' : 'shown'); } catch { /* storage is blocked */ }
});
try { if (localStorage.getItem('annotations') === 'hidden' && !location.hash) annotate(true); } catch { /* storage is blocked */ }

// --- Second view -----------------------------------------------------------

const openers = [...article.querySelectorAll('[data-open]')];
const panes = [...article.querySelectorAll('[data-pane]')];
const outside = [document.querySelector('.header'), document.querySelector('.footer'), ...article.children].filter((x) => !panes.includes(x));
let opener = null;

const stepInView = () => {
  const steps = [...article.querySelectorAll('.step')];
  const line = innerHeight * 0.4;
  return steps.filter((s) => s.getBoundingClientRect().top < line).at(-1) ?? steps[0];
};

function show(id, { focus = true } = {}) {
  const here = stepInView();
  const y = here?.getBoundingClientRect().top;
  for (const pane of panes) pane.classList.toggle('pane--open', pane.id === id);
  for (const button of openers) button.setAttribute('aria-expanded', String(button.dataset.open === id));
  document.documentElement.classList.toggle('has-pane', Boolean(id));
  const pane = panes.find((p) => p.id === id);
  // On a phone the source covers the proof, so the proof behind it must not take focus.
  for (const part of outside) part.inert = Boolean(id) && !wide.matches;
  if (wide.matches && here && scrollY > 0) scrollBy({ top: here.getBoundingClientRect().top - y, behavior: 'instant' });
  if (pane) {
    const n = here?.id.replace('step-', '');
    const part = pane.querySelector(`[data-step="${n}"]`);
    pane.querySelectorAll('.tex').forEach((t) => t.classList.toggle('tex--here', t === part));
    if (focus) pane.focus({ preventScroll: true });
    pane.scrollTop = part && n !== '1' ? part.offsetTop - pane.querySelector('.pane__head').offsetHeight - 16 : 0;
  } else if (focus && opener) {
    opener.focus({ preventScroll: true });
    opener = null;
  }
}

const viewIn = (url) => {
  const id = new URL(url).searchParams.get('view');
  return panes.some((p) => p.id === id) ? id : '';
};

function address(id) {
  const url = new URL(location.href);
  if (id) url.searchParams.set('view', id); else url.searchParams.delete('view');
  return url;
}

function close() {
  if (!viewIn(location.href)) return;
  // Opened from this page: step back, so that the Back button is not used up.
  if (history.state?.opened) history.back();
  else { history.replaceState(null, '', address('')); show(''); }
}

for (const button of openers) {
  button.addEventListener('click', () => {
    const id = button.dataset.open;
    if (viewIn(location.href) === id) { close(); return; }
    opener = button;
    if (viewIn(location.href)) history.replaceState(history.state, '', address(id));
    else history.pushState({ opened: true }, '', address(id));
    show(id);
  });
}
article.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', close));
addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
addEventListener('popstate', () => {
  opener ??= openers.find((b) => b.getAttribute('aria-expanded') === 'true') ?? null;
  const id = viewIn(location.href);
  if (id !== (panes.find((p) => p.classList.contains('pane--open'))?.id ?? '')) show(id);
});
wide.addEventListener('change', () => { for (const part of outside) part.inert = Boolean(viewIn(location.href)) && !wide.matches; });
if (viewIn(location.href)) show(viewIn(location.href), { focus: false });

// --- Way back to the search results ----------------------------------------

const back = article.querySelector('[data-back]');
try {
  const from = sessionStorage.getItem('search:address');
  if (from && new URLSearchParams(location.search).has('from')) {
    back.href = from;
    back.hidden = false;
    back.addEventListener('click', (e) => {
      if (history.length > 1 && document.referrer.split(/[?#]/)[0] === from.split(/[?#]/)[0]) { e.preventDefault(); history.back(); }
    });
  }
} catch { /* storage is blocked */ }
