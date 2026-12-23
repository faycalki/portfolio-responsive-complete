// Replaces the Steam numbers in the page with the newest ones saved in data/steam-stats.json.
const table = document.querySelector('[data-stats]');
if (table) {
  try {
    const answer = await fetch(table.dataset.stats, { cache: 'no-cache' });
    const data = answer.ok ? await answer.json() : null;
    // Without a date the numbers cannot be labelled, so the ones in the page stay.
    if (data?.updated) {
      const names = ['floris', 'medieval', 'tainted'];
      for (const cell of document.querySelectorAll('[data-stat]')) {
        const [name, field] = cell.dataset.stat.split('.');
        const value = name === 'total' ? names.reduce((t, n) => t + data[n].subs, 0) : data[name]?.[field];
        if (name === 'updated') {
          cell.textContent = new Date(data.updated).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
        } else if (Number.isFinite(value)) cell.textContent = value.toLocaleString('en');
      }
    }
  } catch { /* the numbers in the page stay */ }
}
