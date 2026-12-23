// Searches the project list and keeps it in step with what is public on GitHub.
// The list in the page is complete without this script.
(function () {
    const API = 'https://api.github.com/users/faycalki/repos';
    const PER_PAGE = 100;
    const CACHE_KEY = 'public-repos';
    const CACHE_MS = 60 * 60 * 1000;
    // The resume has its own link. The rest are profile files, course templates and forks without work of mine
    const SKIP = ['resume', 'faycalki', 'airbreak', 'portfolio-gamma', 'skills-copilot-codespaces-vscode', 'skills-code-with-codespaces'];
    // Mathematical documents are not part of this site
    const MATH_DOCUMENTS = /\b(proofs|propositions|theorems|latex)\b/i;

    const list = document.getElementById('projects');
    const form = document.querySelector('.search');
    const input = document.getElementById('query');
    const status = document.querySelector('.status');
    const snapshot = status.textContent;
    let source = snapshot;

    const rows = () => [...list.children];
    // Work without a repository, such as graded coursework, stays in the list whatever GitHub answers
    const withRepo = () => rows().filter(row => row.dataset.repo);
    const plain = text => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

    function search() {
        const words = plain(input.value).split(/\s+/).filter(Boolean);
        let shown = 0;
        rows().forEach(row => {
            const text = plain((row.dataset.repo || '') + ' ' + row.textContent);
            row.hidden = !words.every(word => text.includes(word));
            if (!row.hidden) shown++;
        });
        if (!words.length) status.textContent = source;
        else if (shown) status.textContent = `${shown} of ${rows().length} projects match “${input.value.trim()}”.`;
        else status.textContent = `No project matches “${input.value.trim()}”. Try a language or a task, such as Python or search.`;
    }

    function rememberSearch() {
        const url = new URL(location);
        if (input.value.trim()) url.searchParams.set('q', input.value.trim());
        else url.searchParams.delete('q');
        history.replaceState(null, '', url);
    }

    async function fetchRepos() {
        try {
            const cached = JSON.parse(sessionStorage.getItem(CACHE_KEY));
            if (cached && Date.now() - cached.time < CACHE_MS) return cached.repos;
        } catch (err) { /* storage is blocked or damaged, so ask GitHub */ }

        const repos = [];
        for (let page = 1; ; page++) {
            const response = await fetch(`${API}?per_page=${PER_PAGE}&page=${page}`, { signal: AbortSignal.timeout(8000) });
            if (!response.ok) throw new Error(`GitHub answered ${response.status}`);
            const batch = await response.json();
            repos.push(...batch.map(({ name, html_url, description, language, fork, archived, pushed_at }) =>
                ({ name, html_url, description, language, fork, archived, pushed_at })));
            if (batch.length < PER_PAGE) break;
        }
        if (!repos.length) throw new Error('GitHub returned no repositories');
        try {
            sessionStorage.setItem(CACHE_KEY, JSON.stringify({ time: Date.now(), repos }));
        } catch (err) { /* storage is blocked or full, so the next visit asks again */ }
        return repos;
    }

    function element(tag, text, className) {
        const node = document.createElement(tag);
        if (text) node.textContent = text;
        if (className) node.className = className;
        return node;
    }

    function repoLink(repo, text) {
        const link = element('a', text);
        link.href = repo.html_url;
        return link;
    }

    function addTag(row, name) {
        const tags = [...row.querySelectorAll('.tag')].map(tag => tag.textContent);
        if (!tags.includes(name)) row.querySelector('.rows__meta').append(' ', element('span', name, 'tag'));
    }

    function newRow(repo) {
        const row = element('li');
        row.dataset.repo = repo.name;
        const title = element('h2');
        title.append(repoLink(repo, repo.name.replace(/[-_]+/g, ' ')));
        const heading = element('div');
        heading.append(title, element('p', repo.pushed_at.slice(0, 4), 'rows__meta'));
        const details = element('div');
        details.append(element('p', repo.description || 'No description yet.'));
        if (repo.language) details.append(element('p', repo.language, 'rows__meta'));
        row.append(heading, details);
        if (repo.fork) addTag(row, 'Fork');
        return row;
    }

    function update(repos) {
        const open = new Map(repos.map(repo => [repo.name.toLowerCase(), repo]));
        withRepo().forEach(row => {
            const repo = open.get(row.dataset.repo.toLowerCase());
            const privateTag = [...row.querySelectorAll('.tag')].find(tag => tag.textContent === 'Private until graded');
            if (!repo && !privateTag) {
                row.remove();
                return;
            }
            if (repo && privateTag) {
                const title = row.querySelector('h2');
                title.replaceChildren(repoLink(repo, title.textContent));
                privateTag.remove();
            }
            if (repo && repo.archived) addTag(row, 'Archived');
        });

        const listed = new Set([...SKIP, ...withRepo().map(row => row.dataset.repo.toLowerCase())]);
        const added = repos.filter(repo =>
            !listed.has(repo.name.toLowerCase()) && !MATH_DOCUMENTS.test(`${repo.name.replace(/[-_]+/g, ' ')} ${repo.description}`));
        added.map(newRow).forEach((row, i) => {
            if (added[i].archived) addTag(row, 'Archived');
            list.append(row);
        });
        source = `${rows().length} projects, up to date with GitHub.`;
    }

    form.hidden = false;
    form.addEventListener('submit', event => event.preventDefault());
    input.addEventListener('input', () => {
        search();
        rememberSearch();
    });
    input.value = new URLSearchParams(location.search).get('q') || '';
    search();

    fetchRepos().then(update).catch(() => {
        source = `${snapshot} GitHub could not be reached to check for changes.`;
    }).finally(search);
})();
