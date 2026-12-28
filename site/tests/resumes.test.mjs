// The function that shows the résumés. Cloudflare runs it on the site, so it is called directly here.
import assert from 'node:assert/strict';
import test from 'node:test';
import { onRequest } from '../../functions/docs/[file].js';
import { site } from '../content/site.mjs';

const ask = (address) => onRequest({ params: { file: address.split('/').pop() }, next: () => new Response('a file of the site') });
const resumes = [site.resume, site.softwareResume];

test('each résumé address shows the PDF that is in the résumé repository, and nothing keeps an old copy', async (t) => {
  const github = t.mock.method(globalThis, 'fetch', async () => new Response('%PDF', { headers: { 'Content-Type': 'application/octet-stream', 'Content-Security-Policy': 'sandbox' } }));
  for (const address of resumes) {
    const response = await ask(address);
    assert.deepEqual([response.status, await response.text()], [200, '%PDF']);
    assert.deepEqual([...response.headers], [['cache-control', 'no-store'], ['content-type', 'application/pdf']], 'GitHub’s own headers would download or block it');
  }
  assert.deepEqual(github.mock.calls.map((c) => c.arguments[0]), resumes.map((address) => address.replace('docs/', 'https://raw.githubusercontent.com/faycalki/resume/main/')));
});

test('when GitHub refuses or cannot be reached, its own page for the PDF opens', async (t) => {
  for (const answer of [async () => new Response('Too many requests', { status: 429 }), async () => { throw new TypeError('no connection'); }]) {
    t.mock.method(globalThis, 'fetch', answer);
    const response = await ask(resumes[0]);
    assert.equal(response.status, 302);
    assert.equal(response.headers.get('location'), resumes[0].replace('docs/', 'https://github.com/faycalki/resume/blob/main/'));
    assert.equal(response.headers.get('cache-control'), 'no-store');
  }
});

test('other files in docs are served as usual', async () => {
  assert.equal(await (await ask('docs/other.pdf')).text(), 'a file of the site');
});
