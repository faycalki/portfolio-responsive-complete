// Replaces the Steam total in the page with the latest one, which a scheduled workflow saves in data/
(async function () {
    try {
        const response = await fetch('data/steam-stats.json', { cache: 'no-cache' });
        const { updated, ...games } = await response.json();
        const total = Object.values(games).reduce((sum, game) => sum + game.subs, 0);
        // Without a date the figure may be a fallback, so the dated one in the page stays
        if (!updated || !(total > 0)) return;
        document.getElementById('steam-subscriptions').textContent = total.toLocaleString('en');
        document.getElementById('steam-date').textContent =
            new Date(updated).toLocaleDateString('en-GB', { dateStyle: 'long', timeZone: 'UTC' });
    } catch (err) {
        console.warn('Steam figures were not updated:', err);
    }
})();
