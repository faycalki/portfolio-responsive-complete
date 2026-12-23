import assert from 'node:assert/strict';
import test from 'node:test';
import { fetchRepos, refresh } from '../lib/repos.mjs';

const repo = (i, more = {}) => ({ name: `r${i}`, html_url: `https://github.com/u/r${i}`, description: null, language: 'Python', fork: false, archived: false, private: false, visibility: 'public', pushed_at: '2026-01-02T03:04:05Z', ...more });
const server = (pages, fail = {}) => {
  const asked = [];
  return {
    asked,
    fetcher: async (url) => {
      const page = Number(new URL(url).searchParams.get('page'));
      asked.push(page);
      if (fail[page]) return { ok: false, status: fail[page] };
      return { ok: true, json: async () => pages[page - 1] ?? [] };
    },
  };
};
const old = { fetched_at: '2025-12-01', repos: [repo(1), repo(99)] };

test('reads every page', async () => {
  const s = server([[repo(1), repo(2)], [repo(3), repo(4)], [repo(5)]]);
  const got = await fetchRepos({ user: 'u', perPage: 2, fetcher: s.fetcher });
  assert.deepEqual(got.map((r) => r.name), ['r1', 'r2', 'r3', 'r4', 'r5']);
  assert.deepEqual(s.asked, [1, 2, 3]);
  assert.equal(got[0].pushed_at, '2026-01-02');
});

test('drops private repositories and keeps the fork and archived labels', async () => {
  const s = server([[repo(1, { private: true }), repo(2, { visibility: 'internal' }), repo(3, { fork: true, archived: true })]]);
  const got = await fetchRepos({ user: 'u', fetcher: s.fetcher });
  assert.deepEqual(got.map((r) => [r.name, r.fork, r.archived]), [['r3', true, true]]);
});

test('drops the repositories that are hidden on purpose', async () => {
  const s = server([[repo(1), repo(2)]]);
  const got = await fetchRepos({ user: 'u', hide: ['r2'], fetcher: s.fetcher });
  assert.deepEqual(got.map((r) => r.name), ['r1']);
});

test('a repository that is gone or private disappears after a good refresh', async () => {
  const s = server([[repo(1), repo(99, { private: true })]]);
  const r = await refresh(old, { user: 'u', fetcher: s.fetcher, now: new Date('2026-01-05') });
  assert.equal(r.updated, true);
  assert.equal(r.gone, 1);
  assert.deepEqual(r.data.repos.map((x) => x.name), ['r1']);
  assert.equal(r.data.fetched_at, '2026-01-05');
});

test('an outage on any page keeps the last good list', async () => {
  for (const fail of [{ 1: 503 }, { 2: 403 }]) {
    const s = server([[repo(1), repo(2)], [repo(3)]], fail);
    const r = await refresh(old, { user: 'u', perPage: 2, fetcher: s.fetcher });
    assert.equal(r.updated, false);
    assert.equal(r.data, old);
  }
  const r = await refresh(old, { user: 'u', fetcher: async () => { throw new Error('offline'); } });
  assert.equal(r.data, old);
});
