// Reads the public repositories of one GitHub account, page by page.
export async function fetchRepos({ user, api = 'https://api.github.com', token = '', perPage = 100, hide = [], fetcher = fetch }) {
  const all = [];
  for (let page = 1; ; page += 1) {
    const url = `${api}/users/${user}/repos?type=owner&sort=pushed&per_page=${perPage}&page=${page}`;
    const answer = await fetcher(url, {
      headers: { accept: 'application/vnd.github+json', 'user-agent': 'portfolio-build', ...(token ? { authorization: `Bearer ${token}` } : {}) },
      signal: AbortSignal.timeout(20000),
    });
    if (!answer.ok) throw new Error(`GitHub answered ${answer.status} for page ${page}`);
    const list = await answer.json();
    if (!Array.isArray(list)) throw new Error(`Page ${page} is not a list`);
    all.push(...list);
    if (list.length < perPage) break;
  }
  if (!all.length) throw new Error('GitHub returned no repositories');
  // A token could see private repositories. They are dropped here, before
  // anything is saved, and so are the names listed as hidden in content/repos.mjs.
  return all.filter((r) => r.private === false && (r.visibility ?? 'public') === 'public' && !hide.includes(r.name)).map((r) => ({
    name: r.name,
    url: r.html_url,
    description: r.description,
    language: r.language,
    fork: r.fork,
    archived: r.archived,
    pushed_at: r.pushed_at.slice(0, 10),
  }));
}

// The new list, or the last good one when GitHub cannot be read completely.
export async function refresh(previous, options) {
  try {
    const repos = await fetchRepos(options);
    const names = new Set(repos.map((r) => r.name));
    return {
      data: { fetched_at: (options.now ?? new Date()).toISOString().slice(0, 10), source: 'GitHub API', repos },
      updated: true,
      gone: previous.repos.filter((r) => !names.has(r.name)).length,
    };
  } catch (error) {
    return { data: previous, updated: false, reason: error.message };
  }
}
