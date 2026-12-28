// Replaces the Steam numbers in the page with the latest ones, which a scheduled workflow saves in data/
(async function () {
    try {
        const response = await fetch('data/steam-stats.json', { cache: 'no-cache' });
        const { updated, ...games } = await response.json();
        const total = Object.values(games).reduce((sum, game) => sum + game.lifetimeSubs, 0);
        // Without a date the numbers may be fallbacks, so the dated ones in the page stay
        if (!updated || !(total > 0)) return;
        document.getElementById('steam-subscriptions').textContent = total.toLocaleString('en');
        for (const [name, game] of Object.entries(games)) {
            document.getElementById(`steam-${name}`).textContent = game.lifetimeSubs.toLocaleString('en');
        }
        document.getElementById('steam-date').textContent =
            new Date(updated).toLocaleDateString('en-GB', { dateStyle: 'long', timeZone: 'UTC' });
    } catch (err) {
        console.warn('Steam figures were not updated:', err);
    }
})();
