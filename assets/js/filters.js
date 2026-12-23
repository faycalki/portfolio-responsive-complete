// Filters a list on the page and keeps the choice in the address.
for (const form of document.querySelectorAll('[data-filters]')) {
  const list = document.querySelector(form.dataset.filters);
  const items = [...list.children];
  const selects = [...form.querySelectorAll('select')];
  const count = form.querySelector('[data-count]');
  const one = list.dataset.noun;
  const many = list.dataset.nouns ?? `${one}s`;

  const fits = (item, skip) => selects.every((s) => s === skip || !s.value || (item.dataset[s.name] || '').split('|').includes(s.value));

  function apply() {
    let shown = 0;
    for (const item of items) {
      item.hidden = !fits(item);
      if (!item.hidden) shown += 1;
    }
    // Options that would leave the list empty are switched off.
    for (const s of selects) {
      for (const o of s.options) {
        o.disabled = Boolean(o.value) && o.value !== s.value
          && !items.some((item) => fits(item, s) && (item.dataset[s.name] || '').split('|').includes(o.value));
      }
    }
    count.textContent = `${shown} ${shown === 1 ? one : many}${shown === items.length ? '' : ` of ${items.length}`}`;
  }

  function read() {
    const query = new URLSearchParams(location.search);
    for (const s of selects) {
      const value = query.get(s.name) ?? '';
      s.value = [...s.options].some((o) => o.value === value) ? value : '';
    }
    apply();
  }

  form.addEventListener('submit', (e) => e.preventDefault());
  form.addEventListener('change', () => {
    const query = new URLSearchParams(location.search);
    for (const s of selects) { if (s.value) query.set(s.name, s.value); else query.delete(s.name); }
    const text = query.toString();
    history.replaceState(history.state, '', `${location.pathname}${text ? `?${text}` : ''}${location.hash}`);
    apply();
  });
  addEventListener('pageshow', read);
  read();
  // Arriving with a filter already set: go to the list it filters.
  if (selects.some((s) => s.value) && !location.hash) form.scrollIntoView();
}
