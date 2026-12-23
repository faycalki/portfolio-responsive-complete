// Dark mode follows the system setting until the visitor picks the other theme with the toggle
(function () {
    const root = document.documentElement;
    const toggle = document.querySelector('.theme-toggle');
    const system = window.matchMedia('(prefers-color-scheme: dark)');
    const systemTheme = () => system.matches ? 'dark' : 'light';
    const theme = () => root.dataset.theme || systemTheme();
    const show = () => toggle.setAttribute('aria-pressed', theme() === 'dark');

    toggle.addEventListener('click', () => {
        const next = theme() === 'dark' ? 'light' : 'dark';
        // Picking the theme that the system already uses goes back to following the system
        const follow = next === systemTheme();
        if (follow) delete root.dataset.theme;
        else root.dataset.theme = next;
        try {
            if (follow) localStorage.removeItem('theme');
            else localStorage.setItem('theme', next);
        } catch (err) { /* storage is blocked, so the choice lasts for this page only */ }
        show();
    });
    system.addEventListener('change', show);
    show();
    toggle.hidden = false;
})();
