// Uses the built pages in a real browser. Needs Playwright with Chromium.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { serve } from '../../serve.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const axe = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const root = path.resolve(new URL('../../../', import.meta.url).pathname);
const urls = [...fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8').matchAll(/<loc>https:\/\/[^/]+\/([^<]*)<\/loc>/g)].map((m) => m[1]).concat('search/?q=remainder');
const desktop = { viewport: { width: 1280, height: 800 } };
const phone = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true };

let browser;
let site;
before(async () => {
  browser = await chromium.launch();
  // Served from a subfolder, as on a preview address, so absolute paths would fail.
  site = await serve({ dir: root, base: '/preview/site/' });
});
after(async () => { await browser.close(); site.server.close(); });

const open = async (p, options = desktop) => {
  const context = await browser.newContext(options);
  const page = await context.newPage();
  page.setDefaultTimeout(5000);          // a failure should show quickly
  await page.goto(site.url + p, { waitUntil: 'load' });
  return page;
};
const done = (page) => page.context().close();
const focused = (page) => page.evaluate(() => document.activeElement.textContent.trim() || document.activeElement.id);

test('no page has script errors, failed requests or sideways scrolling, from 320 px wide to desktop', async () => {
  await Promise.all([320, 390, 640, 1280].map(async (width) => {
    const context = await browser.newContext({ viewport: { width, height: 800 } });
    const page = await context.newPage();
    const problems = [];
    page.on('pageerror', (e) => problems.push(`${page.url()} ${e.message}`));
    page.on('console', (m) => { if (m.type() === 'error') problems.push(`${page.url()} ${m.text()}`); });
    page.on('response', (r) => { if (r.status() >= 400) problems.push(`${r.status()} ${r.url()}`); });
    for (const u of urls) {
      await page.goto(site.url + u, { waitUntil: 'load' });
      await page.evaluate(() => document.fonts.ready);
      const extra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      if (extra > 0) problems.push(`${u} is ${extra}px too wide at ${width}px`);
    }
    await context.close();
    assert.deepEqual(problems, []);
  }));
});

test('no accessibility violations in axe, light and dark, desktop and phone', async () => {
  const sample = ['', 'projects/', 'projects/room-scanner/', 'projects/bayesian-inference/', 'projects/nhl-expected-goals/', 'projects/wordle-solver/', 'projects/llm-refusal-prediction/', 'projects/gravitational-lens/', 'projects/document-search/', 'projects/rsa-encryption/', 'projects/game-of-life/', 'projects/floris-evolved/', 'math/', 'math/fermat-561/', 'math/subset-sum/', 'math/rules-of-9-and-11/', 'math/fermat-561/?view=latex', 'math/card-shuffle/', 'math/sliding-puzzle/', 'math/tangent-lines/', 'math/circle-regions/', 'math/salamanders/', 'math/two-colours/', 'math/bounded-regions/', 'math/fibonacci-fraction/', 'math/bombelli-cubic/', 'search/?q=remainder', 'resume/', 'about/'];
  await Promise.all([[desktop, 'light'], [phone, 'dark']].map(async ([size, colorScheme]) => {
    const context = await browser.newContext({ ...size, colorScheme });
    const page = await context.newPage();
    for (const u of sample) {
      await page.goto(site.url + u, { waitUntil: 'networkidle' });
      await page.evaluate(() => document.querySelectorAll('details').forEach((d) => { d.open = true; }));
      await page.evaluate(axe);
      const found = await page.evaluate(async () => (await window.axe.run()).violations.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(', ')}`));
      assert.deepEqual(found, [], `${u || 'home'} (${colorScheme})`);
    }
    await context.close();
  }));
});

test('home: the first screen shows the name, the statement, the actions and the simulation', async () => {
  for (const [size, wanted] of [[{ viewport: { width: 1366, height: 768 } }, ['h1', '.hero__say', '.actions', '.shot__models', '.shot svg', '.shot__out']], [phone, ['h1', '.hero__say', '.actions .button:last-child']]]) {
    const page = await open('', size);
    for (const s of wanted) {
      const box = await page.locator(s).first().boundingBox();
      assert.ok(box.y >= 0 && box.y + box.height <= size.viewport.height, `${s} at ${size.viewport.width}px`);
    }
    await done(page);
  }
});

test('home: AI and machine learning projects come first, and the chosen title is shown', async () => {
  const page = await open('');
  assert.match(await page.locator('main > section').nth(1).locator('h2').textContent(), /AI and machine learning/);
  assert.equal(await page.locator('.hero__title').textContent(), 'Computer Scientist and Mathematician');
  assert.match(await page.locator('.hero__role').textContent(), /Seeking AI\/ML and data science roles/);
  for (const id of ['nhl-expected-goals', 'wordle-solver', 'llm-refusal-prediction', 'gravitational-lens']) assert.ok(await page.locator(`#projects a[href*="projects/${id}/"]`).count(), id);
  assert.doesNotMatch(await page.content(), /machine learning engineer/i);
  await done(page);
});

test('word solver: plays a typed word, explains an unknown one, and can be used by keyboard', async () => {
  const page = await open('projects/wordle-solver/');
  const out = page.locator('[data-out]');
  await page.locator('#word').fill('Wines');
  await page.keyboard.press('Enter');
  await out.getByText('Found “wines” in 10 guesses').waitFor();
  assert.equal(await page.locator('[data-rows] tr').count(), 10);
  await page.locator('#word').fill('zzzzz');
  await page.keyboard.press('Enter');
  assert.doesNotMatch(await out.textContent(), /Found/);
  await page.getByRole('button', { name: 'proof', exact: true }).click();
  await out.getByText('Found “proof” in 4 guesses').waitFor();
  await done(page);
});

test('shot model: sliders, dragging, the sum and reset', async () => {
  const page = await open('');
  const read = () => page.locator('.shot__out output').innerText();
  assert.match(await read(), /^13%\s+chance of a goal\s+21 ft from the net, 28° from straight on$/);
  await page.locator('[data-side]').focus();
  for (let i = 0; i < 10; i += 1) await page.keyboard.press('ArrowLeft');
  assert.match(await read(), /^19%[^]*19 ft from the net, 0° from straight on$/);
  await page.getByRole('button', { name: 'Show the sum' }).click();
  assert.match(await page.locator('[data-working]').textContent(), /−0\.791 − 0\.0344 × 19\.0 ft − 0\.0142 × 0\.0° = −1\.44\./);
  const view = await page.locator('.shot svg').boundingBox();
  const puck = await page.locator('[data-puck] .tag').boundingBox();
  await page.mouse.move(puck.x + puck.width / 2, puck.y + puck.height / 2);
  await page.mouse.down();
  await page.mouse.move(view.x + view.width * 0.2, view.y + view.height * 0.9, { steps: 6 });
  await page.mouse.up();
  assert.match(await read(), /^5%[^]*53 ft from the net, 2[89]° from straight on$/);
  await page.getByRole('button', { name: 'Reset' }).click();
  assert.match(await read(), /^13%/);
  assert.equal(await page.locator('[data-working]').isVisible(), false);
  await done(page);
});

test('shot model: choosing a model changes the chance, the sum and what it knows', async () => {
  for (const [p, size] of [['', desktop], ['projects/nhl-expected-goals/', phone]]) {
    const page = await open(p, size);
    const read = () => page.locator('.shot__out output').innerText();
    const both = page.getByRole('radio', { name: 'Distance and angle ROC AUC 0.714' });
    assert.ok(await both.isChecked());
    assert.match(await page.locator('[data-knows]').textContent(), /only the distance and the angle/);
    await page.getByRole('button', { name: 'Show the sum' }).click();
    await page.getByRole('radio', { name: 'Distance only ROC AUC 0.689' }).check();
    assert.match(await read(), /^12%\s+chance of a goal\s+21 ft from the net$/);
    assert.match(await page.locator('[data-working]').textContent(), /^−1\.255 − 0\.0327 × 21\.5 ft = −1\.96\./);
    assert.match(await page.locator('[data-knows]').textContent(), /only the distance, not the angle/);
    await page.keyboard.press('ArrowDown');
    assert.ok(await page.getByRole('radio', { name: 'Angle only ROC AUC 0.561' }).isChecked());
    assert.match(await read(), /^10%\s+chance of a goal\s+28° from straight on$/);
    assert.match(await page.locator('[data-working]').textContent(), /^−1\.944 − 0\.0099 × 27\.8° = −2\.22\./);
    assert.match(await page.locator('[data-knows]').textContent(), /only the angle, not the distance/);
    await page.getByRole('button', { name: 'Reset' }).click();
    assert.ok(await both.isChecked());
    assert.match(await read(), /^13%[^]*21 ft from the net, 28° from straight on$/);
    await done(page);
  }
});

test('scanner: sliders, dragging, boundaries and reset', async () => {
  const page = await open('projects/room-scanner/');
  const phrase = () => page.locator('[data-phrase]').textContent();
  assert.equal(await phrase(), '“1 chair located in front of the camera and at the center of the view.”');
  const x = page.locator('[data-x]');
  await x.focus();
  for (let i = 0; i < 20; i += 1) await page.keyboard.press('ArrowLeft');
  assert.equal(await x.inputValue(), '400');
  assert.match(await phrase(), /in front of the camera/, 'a centre exactly on the boundary is in the middle');
  await page.keyboard.press('ArrowLeft');
  assert.match(await phrase(), /to the left of the camera/);
  await page.getByRole('button', { name: 'Show boundaries' }).click();
  assert.match(await page.locator('[data-working]').textContent(), /390 of 1200 across.*boundaries are at 400 and 800/);
  assert.equal(await page.locator('.bounds').evaluate((e) => getComputedStyle(e).visibility), 'visible');
  const box = await page.locator('[data-target] .box').boundingBox();
  const view = await page.locator('.scanner svg').boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(view.x + view.width * 0.85, view.y + view.height * 0.8, { steps: 6 });
  await page.mouse.up();
  assert.match(await phrase(), /to the right of the camera and towards the bottom of the view/);
  await page.getByRole('button', { name: 'Reset' }).click();
  assert.match(await phrase(), /in front of the camera and at the center/);
  assert.equal(await page.locator('[data-working]').isVisible(), false);
  await done(page);
});

test('delivery example: every state by keyboard, and the linked highlight', async () => {
  const page = await open('projects/bayesian-inference/');
  const value = () => page.locator('[data-posterior]').textContent();
  assert.equal(await value(), '55.6%');
  await page.getByLabel('It arrived late').focus();
  await page.keyboard.press('ArrowRight');
  assert.equal(await value(), '12.2%');
  await page.keyboard.press('ArrowRight');
  assert.equal(await value(), '20.0%');
  await page.locator('summary', { hasText: 'Why?' }).focus();
  await page.keyboard.press('Enter');
  assert.equal(await page.locator('[data-when]:visible').count(), 1);
  assert.equal(await page.locator('[data-when="unknown"]').isVisible(), true);
  await page.getByRole('button', { name: 'Dispatch' }).click();
  assert.equal(await page.locator('.node.lit').textContent(), 'Late dispatchRecord missing');
  assert.ok(await page.locator('[data-when="unknown"] .katex-html .lit').count() >= 2);
  assert.match(await page.locator('.why a').first().getAttribute('href'), /BayesNetBackend\.py#L196$/);
  await done(page);
});

test('card shuffle: three shuffles restore eight cards, and another deck starts fresh', async () => {
  const page = await open('math/card-shuffle/');
  const cards = () => page.locator('[data-cards] li').allInnerTexts().then((t) => t.join(' '));
  const say = () => page.locator('[data-out]').innerText();
  const shuffle = page.getByRole('button', { name: 'Shuffle once' });
  await shuffle.click();
  assert.equal(await cards(), '1 5 2 6 3 7 4 8');
  assert.equal(await say(), 'After 1 shuffle: 2 more to go.');
  await shuffle.click();
  await shuffle.click();
  assert.equal(await cards(), '1 2 3 4 5 6 7 8');
  assert.equal(await say(), 'After 3 shuffles: back in the first order.');
  await page.locator('[data-size]').selectOption('52');
  assert.equal(await say(), '52 cards, not shuffled yet. They need 8 shuffles.');
  await done(page);
});

test('sliding puzzle: says whether a position can be solved, with the proof beside it, and solves it', async () => {
  const page = await open('math/sliding-puzzle/', { ...desktop, reducedMotion: 'reduce' });
  const cell = (i) => page.locator(`[data-cell="${i}"]`);
  const board = () => page.locator('[data-cell]').allInnerTexts().then((t) => t.map((v) => (/\d/.test(v) ? v.trim() : '0')).join(''));
  const say = (name) => page.locator(`[data-${name}]`).innerText();
  const press = (name) => page.getByRole('button', { name, exact: true });
  const beside = () => page.locator('.beside h2:visible').innerText();
  assert.deepEqual([await board(), await say('title'), await say('cycles'), await say('swaps')], ['321456780', 'Cannot be solved', '(1 3)', 'odd']);
  assert.equal(await beside(), 'My proof for the first position');
  assert.equal(await press('Solve it').getAttribute('aria-disabled'), 'true');

  await press('Put in order').click();
  await cell(0).click({ force: true });  // not beside the empty square
  assert.equal(await board(), '123456780');
  await cell(5).focus();
  await page.keyboard.press('Enter');
  assert.deepEqual([await board(), await say('title'), await say('steps')], ['123450786', 'Can be solved', '1 step, odd']);
  assert.equal(await say('text'), 'The rearrangement and the steps of the empty square are both odd, so they match.');
  assert.equal(await beside(), 'The rule from the proof');

  await press('Swap any two tiles').click();
  await cell(0).click();
  await cell(1).click();
  assert.deepEqual([await board(), await say('title')], ['213450786', 'Cannot be solved']);
  assert.equal(await press('Swap any two tiles').getAttribute('aria-pressed'), 'false');

  await page.locator('[data-try="2"]').click();
  assert.equal(await say('text'), 'The rearrangement and the steps of the empty square are both even, so they match.');
  await press('Solve it').click();
  assert.deepEqual([await board(), await say('title'), await say('hint')], ['123456780', 'Solved', 'Solved in 24 moves.']);
  await press('Random position').click();
  assert.match(await say('title'), /^(Can be solved|Cannot be solved|Solved)$/);
  await done(page);
});

test('sliding puzzle: the solution plays move by move, and a press stops it', async () => {
  const page = await open('math/sliding-puzzle/');
  const board = () => page.locator('[data-cell]').allInnerTexts().then((t) => t.join());
  await page.locator('[data-try="1"]').click();
  await page.getByRole('button', { name: 'Solve it' }).click();
  await page.getByText('Move 2 of 21').waitFor();
  await page.locator('[data-cell="4"]').click({ force: true });
  const stopped = await board();
  await page.waitForTimeout(500);
  assert.equal(await board(), stopped);
  assert.equal(await page.locator('[data-title]').innerText(), 'Can be solved');
  await done(page);
});

test('tangent lines: sliders and dragging, with two lines, one and none', async () => {
  const page = await open('math/tangent-lines/');
  const read = () => page.locator('.play__out output').innerText();
  assert.equal(await read(), 'Two tangent lines from (7, 8): y = 4x − 20 and y = −2x + 22');
  const set = (name, v) => page.locator(`[data-${name}]`).evaluate((e, value) => { e.value = value; e.dispatchEvent(new Event('input')); }, v);
  await set('x', 6);
  await set('y', 12);
  assert.equal(await read(), 'One tangent line from (6, 12): y = 12');
  await page.locator('.play__view').scrollIntoViewIfNeeded();
  const view = await page.locator('.play__view svg').boundingBox();
  const point = await page.locator('[data-point] .tag').boundingBox();
  await page.mouse.move(point.x + point.width / 2, point.y + point.height / 2);
  await page.mouse.down();
  await page.mouse.move(point.x + point.width / 2, view.y + view.height * 0.2, { steps: 5 });
  await page.mouse.up();
  assert.match(await read(), /^No tangent lines from/);
  await page.getByRole('button', { name: 'Back to (7, 8)' }).click();
  assert.match(await read(), /^Two tangent lines from \(7, 8\)/);
  await done(page);
});

test('circle: the slider adds points and counts regions', async () => {
  const page = await open('math/circle-regions/');
  const read = () => page.locator('.play__out output').innerText().then((t) => t.replace(/\s+/g, ' '));
  assert.equal(await read(), '31 regions 6 points, 15 lines, 15 crossings. Doubling would give 32.');
  await page.locator('[data-n]').focus();
  await page.keyboard.press('ArrowRight');
  assert.equal(await read(), '57 regions 7 points, 21 lines, 35 crossings. Doubling would give 64.');
  assert.equal(await page.locator('[data-dots] circle').count(), 35);
  for (let i = 0; i < 4; i += 1) await page.keyboard.press('ArrowLeft');
  assert.equal(await read(), '4 regions 3 points, 3 lines, 0 crossings. Doubling still works.');
  await done(page);
});

test('salamanders: meetings change the counts and never the set of remainders', async () => {
  const page = await open('math/salamanders/');
  const amounts = () => page.locator('[data-amount]').allInnerTexts();
  const remainders = () => page.locator('[data-remainder]').allInnerTexts().then((r) => r.sort().join(''));
  await page.getByRole('button', { name: 'Red and green' }).click();
  assert.deepEqual(await amounts(), ['14', '7', '9']);
  for (let i = 0; i < 3; i += 1) {
    await page.getByRole('button', { name: '100 random meetings' }).click();
    assert.equal(await remainders(), '012');
    assert.equal((await amounts()).reduce((a, b) => a + Number(b), 0), 30);
  }
  await page.getByRole('button', { name: 'Start again' }).click();
  assert.deepEqual(await amounts(), ['15', '8', '7']);
  await done(page);
});

test('proof: on a phone no formula is cut off, in any proof', async () => {
  const page = await open('math/', phone);
  const cut = [];
  for (const u of urls.filter((x) => /^math\/[^/]+\/$/.test(x))) {
    await page.goto(site.url + u);
    await page.evaluate(() => document.fonts.ready);
    if (await page.locator('.display').evaluateAll((all) => all.some((d) => d.clientWidth && d.scrollWidth > d.clientWidth + 1))) cut.push(u);
  }
  assert.deepEqual(cut, []);
  await done(page);
});

test('proof: on a wide screen the equals signs line up, and the other form stays hidden', async () => {
  const page = await open('math/fixed-sums/');
  assert.equal(await page.locator('.display .katex-display:visible').count(), await page.locator('.display').count());
  assert.equal(await page.locator('.rows:visible').count(), 0);
  await done(page);
});

test('proof: annotations can be hidden, and the choice is kept', async () => {
  const page = await open('math/fermat-561/');
  assert.equal(await page.locator('.margin').first().isVisible(), true);
  await page.getByRole('button', { name: 'Hide annotations' }).click();
  for (const s of ['.margin', '.step__title', '.gutter', '.step--figure']) assert.equal(await page.locator(s).first().isVisible(), false, s);
  assert.equal(await page.locator('.own').count(), 3);
  assert.equal(await page.locator('.own').nth(2).isVisible(), true);
  await page.reload();
  assert.equal(await page.locator('.margin').first().isVisible(), false);
  await page.getByRole('button', { name: 'Show annotations' }).click();
  assert.equal(await page.locator('.margin').first().isVisible(), true);
  await done(page);
});

test('proof: the source opens beside the text, and Escape, Close and Back return to the button', async () => {
  const page = await open('math/fermat-561/');
  const button = page.getByRole('button', { name: 'LaTeX source' });
  const pane = page.locator('#latex');
  await page.locator('#step-2').evaluate((e) => e.scrollIntoView());
  for (const leave of [() => page.keyboard.press('Escape'), () => pane.getByRole('button', { name: 'Close' }).click(), () => page.goBack()]) {
    await button.click();
    assert.equal(await pane.isVisible(), true);
    assert.match(page.url(), /view=latex/);
    assert.equal(await page.evaluate(() => document.activeElement.id), 'latex');
    assert.equal(await page.locator('#step-2 .own').isVisible(), true, 'the proof stays readable');
    assert.equal(await page.locator('.tex--here').getAttribute('data-step'), '2');
    await leave();
    await pane.waitFor({ state: 'hidden' });
    assert.doesNotMatch(page.url(), /view=/);
    assert.equal(await focused(page), 'LaTeX source');
  }
  await done(page);
});

test('proof on a phone: the source covers the page and the place is kept', async () => {
  const page = await open('math/rules-of-9-and-11/', phone);
  await page.evaluate(() => document.fonts.ready);
  await page.locator('#step-4').evaluate((e) => e.scrollIntoView());
  const before = await page.evaluate(() => scrollY);
  assert.ok(before > 500);
  // A plain touch. locator.tap() would scroll the page by itself first.
  const button = await page.getByRole('button', { name: 'LaTeX source' }).boundingBox();
  await page.touchscreen.tap(button.x + 20, button.y + 15);
  const box = await page.locator('#latex').boundingBox();
  assert.equal(Math.round(box.width), 390);
  assert.equal(await page.locator('.sheet').evaluate((e) => e.inert), true);
  await page.locator('#latex').getByRole('button', { name: 'Close' }).tap();
  await page.locator('#latex').waitFor({ state: 'hidden' });
  assert.equal(await page.evaluate(() => scrollY), before);
  assert.equal(await page.locator('.sheet').evaluate((e) => e.inert), false);
  await done(page);
});

test('a direct link to a step or to the source works', async () => {
  const page = await open('math/forty-divides-n/#step-6');
  const top = await page.locator('#step-6').evaluate((e) => e.getBoundingClientRect().top);
  assert.ok(top > 40 && top < 200, `step at ${top}`);
  await page.goto(`${site.url}math/fermat-561/?view=related`);
  assert.equal(await page.locator('#related').isVisible(), true);
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('#related').isVisible(), false);
  await done(page);
});

test('copying gives the original LaTeX', async () => {
  const context = await browser.newContext({ ...desktop, permissions: ['clipboard-read', 'clipboard-write'] });
  const page = await context.newPage();
  await page.goto(`${site.url}math/fermat-561/?view=latex`);
  await page.locator('[data-copy-from="#tex-2"]').click();
  await page.getByText('Copied').first().waitFor();
  assert.match(await page.evaluate(() => navigator.clipboard.readText()), /\\overline\{a\^2\}\^\{280\}/);
  await page.goto(site.url);
  await page.locator('.hero [data-copy]').click();
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), 'root@faycalkilali.com');
  await context.close();
});

test('search: typeset passages, shared address, and the way back', async () => {
  const page = await open('search/?q=%5Cforall&kind=proof');
  await page.locator('.context .katex').first().waitFor();
  assert.match((await page.locator('.results h2').allTextContents()).join(' '), /digits/);
  assert.equal(await page.locator('.hit-math annotation').first().evaluate((e) => e.textContent.includes('\\forall')), true);
  assert.equal(await page.getByLabel('Proofs').isChecked(), true);

  await page.locator('#q').fill('modular arithmetic');
  await page.waitForURL(/q=modular\+arithmetic&kind=proof/);
  await page.locator('.context').first().waitFor();
  const target = page.locator('.results h2 a').nth(3);
  await target.scrollIntoViewIfNeeded();
  const title = await target.textContent();
  const y = await target.evaluate((e) => e.getBoundingClientRect().top);
  await target.click();
  await page.waitForURL(/math\/.*from=search/);
  assert.equal(await page.locator('h1').textContent(), title);
  await page.getByRole('link', { name: 'Back to the search results' }).click();
  await page.waitForURL(/search\/\?q=modular\+arithmetic&kind=proof/);
  await page.waitForFunction((t) => document.activeElement.textContent === t, title);
  assert.equal(await page.locator('#q').inputValue(), 'modular arithmetic');
  const now = await page.locator('.results h2 a').nth(3).evaluate((e) => e.getBoundingClientRect().top);
  assert.ok(Math.abs(now - y) < 40, `was at ${y}, came back at ${now}`);
  await done(page);
});

test('search: nothing found, and data that does not load', async () => {
  const page = await open('search/?q=zzzzqqq');
  await page.getByText('Nothing found').waitFor();
  await page.route('**/search.json', (r) => r.abort());
  await page.goto(`${site.url}search/?q=prime`);
  await page.getByText('did not load').waitFor();
  await done(page);
});

test('filters: combine, stay in the address and never end empty', async () => {
  const page = await open('math/');
  await page.getByLabel('Topic').selectOption('combinatorics');
  const all = await page.locator('#proof-list > li').count();
  const some = await page.locator('#proof-list > li:visible').count();
  assert.ok(some > 2 && some < all);
  assert.equal(await page.locator('[data-count]').textContent(), `${some} entries of ${all}`);
  assert.match(page.url(), /topic=combinatorics/);
  await page.reload();
  assert.equal(await page.locator('#proof-list > li:visible').count(), some);
  // Choices that would leave the list empty cannot be picked; the others give something.
  const options = (state) => page.locator(`select[name="technique"] option${state}`).evaluateAll((o) => o.map((x) => x.value).filter(Boolean));
  assert.ok((await options(':disabled')).length > 0);
  for (const value of (await options(':enabled')).slice(0, 4)) {
    await page.locator('select[name="technique"]').selectOption(value);
    assert.ok(await page.locator('#proof-list > li:visible').count() > 0, value);
  }
  await page.goto(`${site.url}projects/?tool=PyTorch`);
  assert.ok(await page.locator('#project-list > li:visible').count() >= 2);
  await done(page);
});

test('keyboard: the skip link comes first, focus is visible, and the theme is remembered', async () => {
  const page = await open('');
  await page.keyboard.press('Tab');
  assert.equal(await focused(page), 'Skip to the content');
  await page.keyboard.press('Enter');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'content');
  await page.keyboard.press('Tab');
  assert.equal(await focused(page), 'See the shot model');
  assert.notEqual(await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle), 'none');
  await page.getByRole('button', { name: 'Dark' }).click();
  await page.goto(`${site.url}math/`);
  assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'dark');
  await done(page);
});

test('nothing moves or plays by itself', async () => {
  const page = await open('projects/game-of-life/', { ...desktop, reducedMotion: 'reduce' });
  assert.equal(await page.locator('video').evaluate((v) => v.paused && !v.autoplay), true);
  for (const u of ['', 'math/fermat-561/', 'projects/bayesian-inference/']) {
    await page.goto(site.url + u);
    assert.equal(await page.evaluate(() => document.getAnimations().length), 0);
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('*')].filter((e) => { const s = getComputedStyle(e); return s.animationName !== 'none' || Number.parseFloat(s.transitionDuration) > 0; }).length), 0);
  }
  await done(page);
});

test('without JavaScript the proofs, the results and the source can still be read', async () => {
  const page = await open('math/fermat-561/', { ...desktop, javaScriptEnabled: false });
  assert.equal(await page.locator('.margin').first().isVisible(), true);
  assert.equal(await page.locator('#latex pre').first().isVisible(), true);
  assert.equal(await page.locator('.tools').isVisible(), false);
  await page.goto(`${site.url}projects/bayesian-inference/`);
  assert.ok((await page.locator('noscript').allTextContents()).join(' ').includes('12.2%'));
  await page.goto(`${site.url}math/sliding-puzzle/`);
  assert.match(await page.locator('.goals').innerText(), /Cannot be solved[^]*Can be solved[^]*Can be solved/);
  assert.equal(await page.locator('.play__board').isVisible(), false);
  await page.goto(`${site.url}math/circle-regions/`);
  assert.match(await page.locator('.play__out').innerText(), /^31/);
  await page.goto(`${site.url}projects/room-scanner/`);
  assert.match(await page.locator('.phrase').textContent(), /in front of the camera/);
  await done(page);
});

test('pictures loaded late do not push the text around', async () => {
  const page = await open('', phone);
  const shift = await page.evaluate(async () => {
    let sum = 0;
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) sum += e.value; }).observe({ type: 'layout-shift', buffered: true });
    for (let y = 0; y < document.body.scrollHeight; y += 400) { scrollTo(0, y); await new Promise((r) => { setTimeout(r, 40); }); }
    return sum;
  });
  assert.equal(await page.evaluate(() => [...document.images].every((i) => i.complete && i.naturalWidth > 0)), true);
  assert.ok(shift < 0.05, `layout shift ${shift}`);
  await done(page);
});

test('an unknown address shows a page with working links', async () => {
  const at = await serve({ dir: root });
  const page = await browser.newPage();
  const answer = await page.goto(`${at.url}no/such/page/`);
  assert.equal(answer.status(), 404);
  await page.locator('main').getByRole('link', { name: 'Math proofs' }).click();
  assert.equal(await page.locator('h1').textContent(), 'Math proofs');
  await page.close();
  at.server.close();
});
