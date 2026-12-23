// Loads two versions of the home page under the same conditions and prints the medians.
//
//   git worktree add /tmp/old origin/master
//   node checks/compare.mjs /tmp/old
//
// Conditions: a phone screen, processor slowed 4 times, 1.6 Mbit/s with 150 ms delay,
// an empty cache, compressed text, and outside requests blocked so that both versions
// depend only on this computer. The number of blocked requests is printed.
import http from 'node:http';
import { createRequire } from 'node:module';
import path from 'node:path';
import zlib from 'node:zlib';
import { serve } from '../serve.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const here = path.resolve(new URL('../../', import.meta.url).pathname);
const old = process.argv[2];
if (!old) { console.error('Give the folder of the other version.'); process.exit(2); }
const RUNS = Number(process.env.RUNS || 5);

// Compresses text as a real host does.
async function compressed(dir) {
  const inner = await serve({ dir });
  const outer = http.createServer((req, res) => {
    http.get(new URL(req.url, inner.url), (r) => {
      const text = /text|javascript|json|svg|xml/.test(r.headers['content-type']);
      res.writeHead(r.statusCode, { ...r.headers, ...(text ? { 'content-encoding': 'gzip' } : {}) });
      (text ? r.pipe(zlib.createGzip()) : r).pipe(res);
    });
  });
  await new Promise((ok) => { outer.listen(0, '127.0.0.1', ok); });
  return { url: `http://127.0.0.1:${outer.address().port}/`, close: () => { outer.close(); inner.server.close(); } };
}

const median = (xs) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];
const browser = await chromium.launch();

async function load(base) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  let blocked = 0;
  await page.route((u) => u.hostname !== '127.0.0.1', (r) => { blocked += 1; return r.abort(); });
  const cdp = await context.newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 200000, uploadThroughput: 93750 });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  let bytes = 0;
  let requests = 0;
  cdp.on('Network.loadingFinished', (e) => { bytes += e.encodedDataLength; requests += 1; });
  await page.addInitScript(() => {
    window.seen = { lcp: 0, cls: 0, busy: 0 };
    new PerformanceObserver((l) => { for (const e of l.getEntries()) window.seen.lcp = e.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true });
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.seen.cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
    new PerformanceObserver((l) => { for (const e of l.getEntries()) window.seen.busy += Math.max(0, e.duration - 50); }).observe({ type: 'longtask', buffered: true });
  });
  await page.goto(base, { waitUntil: 'load' });
  await page.waitForTimeout(1200);
  const m = await page.evaluate(() => ({
    fcp: performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? 0,
    ...window.seen,
    load: performance.getEntriesByType('navigation')[0].loadEventEnd,
  }));
  await context.close();
  return { ...m, kb: bytes / 1024, requests, blocked };
}

const rows = [];
for (const [name, dir] of [['other version', path.resolve(old)], ['this version', here]]) {
  const site = await compressed(dir);
  const runs = [];
  for (let i = 0; i < RUNS; i += 1) runs.push(await load(site.url));
  const m = (k) => median(runs.map((r) => r[k]));
  rows.push({
    version: name,
    'first paint (s)': (m('fcp') / 1000).toFixed(2),
    'main content (s)': (m('lcp') / 1000).toFixed(2),
    'fully loaded (s)': (m('load') / 1000).toFixed(2),
    'layout shift': m('cls').toFixed(3),
    'blocked time (ms)': Math.round(m('busy')),
    'sent (KB)': Math.round(m('kb')),
    requests: m('requests'),
    'outside requests blocked': m('blocked'),
  });
  site.close();
}
await browser.close();
console.log(`Median of ${RUNS} loads each.`);
for (const key of Object.keys(rows[0])) console.log(`${key.padEnd(26)} ${String(rows[0][key]).padStart(14)} ${String(rows[1][key]).padStart(14)}`);
