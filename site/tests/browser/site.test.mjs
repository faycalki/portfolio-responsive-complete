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
const urls = [...fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8').matchAll(/<loc>https:\/\/[^/]+\/([^<]*)<\/loc>/g)].map((m) => m[1]).concat('math/search/?q=remainder');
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
  const sample = ['', 'projects/', 'demos/', 'demos/regression/', 'demos/bayesian-network/', 'demos/room-scanner/', 'demos/guess-the-object/', 'demos/fractals/', 'math/', 'math/fermat-561/', 'math/subset-sum/', 'math/rules-of-9-and-11/', 'math/fermat-561/?view=latex', 'math/card-shuffle/', 'math/sliding-puzzle/', 'math/tangent-lines/', 'math/circle-regions/', 'math/salamanders/', 'math/two-colours/', 'math/bounded-regions/', 'math/fibonacci-fraction/', 'math/bombelli-cubic/', 'math/search/?q=remainder'];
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

test('home: the name, both degrees, the roles and the rink are on the first screen, the scores come next', async () => {
  const page = await open('', { viewport: { width: 1366, height: 768 } });
  const about = await page.locator('.rink').innerText();
  assert.match(about, /machine learning models/);
  assert.match(about, /NHL play-by-play data: 389,328 shots on goal from the 2016-17 to 2022-23 regular seasons/);
  for (const q of ['h1', '.hero__degrees', '.hero__role', '.hero .actions', '.rink__about', '.rink__models', '.rink__ice', '.rink__out']) {
    const box = await page.locator(q).boundingBox();
    assert.ok(box.y >= 0 && box.y + box.height <= 768, q);
  }
  // AI/ML comes first and software second, in the text, the résumés and the order of the projects.
  assert.match(await page.locator('.hero__role').textContent(), /Seeking AI\/ML and data science roles.*Also seeking software development roles/s);
  assert.deepEqual(await page.locator('.hero .actions a').allTextContents(), ['NHL case study', 'AI/ML résumé', 'Software résumé']);
  assert.equal(await page.locator('main > section').nth(1).locator('h2').textContent(), 'Where the shot was taken does most of the work');
  assert.deepEqual((await page.locator('main > section > h2').allTextContents()), ['Experience', 'Selected projects', 'More to try', 'More machine learning projects', 'Software projects', 'Working with others', 'Skills', 'Coursework', 'Contact']);
  assert.doesNotMatch(await page.content(), /machine learning engineer/i);
  await done(page);
});

test('résumé menu: opens by mouse, keyboard or finger, links both résumés and closes again', async () => {
  const list = (page) => page.locator('.menu ul');
  const page = await open('projects/');
  await page.locator('.menu summary').click();
  assert.deepEqual(await list(page).locator('a').evaluateAll((all) => all.map((a) => [a.textContent, a.href.split('/').pop()])), [
    ['AI/ML résumé (PDF)', 'faycal_kilali_resume_2pager.pdf'],
    ['Software résumé (PDF)', 'faycal_kilali_resume_2pager_software.pdf'],
  ]);
  await page.locator('h1').click();
  assert.equal(await list(page).isVisible(), false, 'a click beside it closes it');
  await page.locator('.menu summary').focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  assert.equal(await focused(page), 'AI/ML résumé (PDF)');
  await page.keyboard.press('Escape');
  assert.equal(await list(page).isVisible(), false);
  assert.equal(await focused(page), 'Résumés');
  await page.keyboard.press('Enter');
  for (let i = 0; i < 3; i += 1) await page.keyboard.press('Tab');
  assert.equal(await focused(page), 'Contact');
  assert.equal(await list(page).isVisible(), false, 'leaving it closes it');
  await done(page);

  for (const width of [320, 390, 520, 700]) {
    const small = await open('', { ...phone, viewport: { width, height: 844 } });
    await small.locator('.menu summary').tap();
    const box = await list(small).boundingBox();
    assert.ok(box.x >= 0 && box.x + box.width <= width, `the list fits at ${width}px`);
    await done(small);
  }
});

test('on a phone every column of the results shows, and the header leaves most of the first screen to the page', async () => {
  for (const width of [360, 390, 430]) {
    for (const p of ['work/nhl-expected-goals/', 'work/object-detection/', 'work/word-solver/', 'evaluations/']) {
      const page = await open(p, { ...phone, viewport: { width, height: 664 } });
      const [table, header] = await page.evaluate(() => [document.querySelector('.scroll:has(.num)'), document.querySelector('.header')].map((e) => [e.scrollWidth - e.clientWidth, e.offsetHeight]));
      assert.equal(table[0], 0, `${p}: the table is cut off at ${width}px`);
      assert.ok(header[1] < 664 / 4, `${p}: the header is ${header[1]}px high at ${width}px`);
      for (const link of await page.locator('.nav > a, .menu summary').all()) assert.ok((await link.boundingBox()).height >= 36, 'the menu stays easy to tap');
      await done(page);
    }
  }
});

test('rink on a phone: the puck follows a finger, and the page still scrolls beside it', async () => {
  const page = await open('', phone);
  const session = await page.context().newCDPSession(page);
  const swipe = async (from, to) => {
    await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [from] });
    for (let i = 1; i <= 8; i += 1) await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: from.x + ((to.x - from.x) * i) / 8, y: from.y + ((to.y - from.y) * i) / 8 }] });
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  };
  await page.locator('.rink__ice').evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
  const top = await page.evaluate(() => scrollY);
  const grab = await page.locator('.rink__grab').boundingBox();
  assert.ok(Math.min(grab.width, grab.height) >= 44, `the puck is ${grab.width}px wide`);
  const middle = { x: grab.x + grab.width / 2, y: grab.y + grab.height / 2 };
  await swipe(middle, { x: middle.x - 100, y: middle.y + 60 });
  assert.match(await page.locator('.rink__out output').innerText(), /^9%|^8%|^10%/);
  assert.equal(await page.evaluate(() => scrollY), top, 'the page stays still while the puck moves');
  await page.waitForTimeout(400); // browsers drop a tap that comes right after a swipe
  const rink = await page.locator('.rink__ice').boundingBox();
  await page.touchscreen.tap(rink.x + rink.width * 0.7, rink.y + rink.height * 0.8);
  assert.match(await page.locator('.rink__out output').innerText(), /^7%[^]*43 ft from the net/, 'a tap on the ice brings the puck there');
  const ice = await page.locator('.rink__ice').boundingBox();
  await swipe({ x: ice.x + ice.width * 0.92, y: ice.y + ice.height * 0.9 }, { x: ice.x + ice.width * 0.92, y: ice.y + ice.height * 0.9 - 150 });
  await page.waitForFunction((y) => scrollY > y + 50, top);
  await done(page);
});

test('shot models: choosing one by mouse, keyboard or finger changes the estimate, the sum and the marked score', async () => {
  const read = (page) => page.locator('.rink__out output').innerText().then((t) => t.replace(/\s+/g, ' '));
  const marked = (page) => page.locator('.bars__row strong:visible').evaluateAll((all) => all.map((e) => e.parentElement.parentElement.textContent));
  const page = await open('');
  assert.deepEqual(await marked(page), ['Distance and angle, the model above']);
  await page.getByRole('button', { name: 'Show the sum' }).click();
  await page.locator('.rink__models label', { hasText: 'Distance only' }).click();
  assert.equal(await read(page), '12% chance of a goal 21 ft from the net');
  assert.match(await page.locator('[data-working]').textContent(), /^−1\.255 − 0\.0327 × 21\.5 ft = −1\.96\./);
  assert.match(await page.locator('.rink figcaption').textContent(), /It knows only the distance, not the angle/);
  assert.equal(await page.locator('[data-share]').textContent(), '69%');
  assert.deepEqual(await marked(page), ['Distance only, the model above']);
  assert.equal(await page.locator('.rink__middle').evaluate((e) => getComputedStyle(e).visibility), 'hidden');
  await page.keyboard.press('ArrowRight');
  assert.equal(await page.getByRole('radio', { name: 'Angle only' }).isChecked(), true);
  assert.equal(await read(page), '10% chance of a goal 28° from straight on');
  assert.equal(await page.locator('[data-share]').textContent(), '56%');
  assert.notEqual(await page.locator('.rink__models input:checked + span').evaluate((e) => getComputedStyle(e).outlineStyle), 'none');
  await page.getByRole('button', { name: 'Reset' }).click();
  assert.match(await read(page), /^13%/);
  assert.deepEqual(await marked(page), ['Distance and angle, the model above']);
  await done(page);

  const small = await open('', phone);
  for (const label of await small.locator('.rink__models label').all()) assert.ok((await label.boundingBox()).height >= 36);
  await small.locator('.rink__models label', { hasText: 'Angle only' }).tap();
  assert.match(await read(small), /^10%/);
  await done(small);
});

test('shot model: sliders, dragging, the sum and reset', async () => {
  const page = await open('');
  const read = () => page.locator('.rink__out output').innerText();
  assert.match(await read(), /^13%\s+chance of a goal\s+21 ft from the net, 28° from straight on$/);
  await page.locator('[data-side]').focus();
  for (let i = 0; i < 10; i += 1) await page.keyboard.press('ArrowLeft');
  assert.match(await read(), /^19%[^]*19 ft from the net, 0° from straight on$/);
  await page.getByRole('button', { name: 'Show the sum' }).click();
  assert.match(await page.locator('[data-working]').textContent(), /−0\.791 − 0\.0344 × 19\.0 ft − 0\.0142 × 0\.0° = −1\.44\./);
  const view = await page.locator('.rink__ice').boundingBox();
  const puck = await page.locator('[data-puck]').boundingBox();
  await page.mouse.move(puck.x + puck.width / 2, puck.y + puck.height / 2);
  await page.mouse.down();
  await page.mouse.move(view.x + view.width * 0.2, view.y + view.height * 0.9, { steps: 6 });
  const held = await read();
  await page.mouse.up();
  assert.match(held, /^5%[^]*5[34] ft from the net, 2[89]° from straight on$/);
  assert.equal(await read(), held, 'letting go does not move the puck');
  await page.mouse.click(view.x + view.width * 0.7, view.y + view.height * 0.8);
  assert.match(await read(), /^7%[^]*43 ft from the net, 23° from straight on$/, 'a click on the ice brings the puck there');
  await page.getByRole('button', { name: 'Reset' }).click();
  assert.match(await read(), /^13%/);
  assert.equal(await page.locator('[data-working]').isVisible(), false);
  await done(page);
});

test('word agent: finds a typed, picked or random word guess by guess, and explains what it cannot play', async () => {
  const page = await open('');
  const agent = page.locator('#word-agent');
  const say = () => agent.locator('output').innerText();
  const shown = () => agent.locator('tbody tr:visible').count();
  assert.equal(await say(), 'Found “spike” in 4 guesses');
  await agent.locator('input').fill('Model');
  await page.keyboard.press('Enter');
  assert.equal(await say(), 'Looking for “model”');
  assert.equal(await shown(), 1, 'the first guess comes at once');
  await agent.locator('output', { hasText: 'Found “model” in 4 guesses' }).waitFor();
  assert.equal(await shown(), 4);
  assert.deepEqual(await agent.locator('tbody tr').last().locator('td').allTextContents(), ['1', '0.00', '0.00']);
  for (const [word, answer] of [['ab', /five letters/], ['zzzzz', /does not know “zzzzz”/], ['witch', /rude word/]]) {
    await agent.locator('input').fill(word);
    await agent.getByRole('button', { name: 'Find it' }).click();
    assert.match(await say(), answer);
    assert.equal(await shown(), 0);
  }
  await done(page);

  const small = await open('', { ...phone, reducedMotion: 'reduce' });
  const there = small.locator('#word-agent');
  await there.getByRole('button', { name: /hardest/ }).tap();
  assert.equal(await there.locator('output').innerText(), 'Found “wines” in 10 guesses', 'no pauses when motion is reduced');
  await there.getByRole('button', { name: 'a random word' }).tap();
  assert.match(await there.locator('output').innerText(), /^Found “[a-z]{5}” in \d guess(es)?$/);
  for (const button of await there.locator('button').all()) assert.ok((await button.boundingBox()).height >= 36);
  await done(small);
});

test('regression demo: sliders, experiments and new points refit both models', async () => {
  const page = await open('demos/regression/');
  const cells = () => page.locator('tbody .num').allTextContents();
  const start = await cells();
  assert.equal(start.length, 6);
  assert.match(await page.locator('[data-verdict]').innerText(), /fits the noise/);
  await page.getByRole('button', { name: '5. Regularization' }).click();
  assert.equal(await page.locator('[data-lambda-out]').innerText(), '0.1');
  const regular = await cells();
  assert.ok(Number(regular[3]) < Number(start[3]), 'λ lowers the error of the polynomial on new points');
  await page.locator('[data-steps]').focus();
  await page.keyboard.press('Home');
  assert.match(await page.locator('[data-verdict]').innerText(), /still on its way/);
  await page.keyboard.press('End');
  assert.deepEqual(await cells(), regular);
  await page.getByRole('button', { name: '3. More points' }).click();
  assert.equal(await page.locator('.dot').count(), 250);
  const before = await page.locator('.dot').first().getAttribute('cy');
  await page.getByRole('button', { name: 'New random points' }).click();
  assert.notEqual(await page.locator('.dot').first().getAttribute('cy'), before);
  await done(page);
});

test('Bayesian network demo: evidence by button, by click and by keyboard', async () => {
  const page = await open('demos/bayesian-network/', { ...desktop, colorScheme: 'dark' });
  const answer = () => page.locator('[data-sentence]').innerText();
  assert.equal(await answer(), 'Chance of a burglary: 1.6%');
  await page.getByRole('button', { name: 'Mary calls too' }).click();
  assert.equal(await answer(), 'Chance of a burglary: 28.4%');
  const quake = page.getByRole('group', { name: 'Earthquake' });
  await quake.getByRole('radio', { name: 'Yes' }).check();
  assert.equal(await answer(), 'Chance of a burglary: 0.33%');
  assert.equal(await page.getByRole('button', { name: 'Then you hear' }).getAttribute('aria-pressed'), 'true');
  await quake.getByRole('radio', { name: 'Yes' }).focus();
  await page.keyboard.press('ArrowRight');
  assert.equal(await quake.locator('[data-chance]').innerText(), '0%');
  await page.getByText('How the algorithm got there').click();
  assert.deepEqual(await page.locator('[data-steps] tr th').allTextContents(), ['Alarm'], 'only the alarm is left to remove');
  await page.getByRole('button', { name: 'Start over' }).click();
  assert.equal(await answer(), 'Chance of a burglary: 0.10%');
  await done(page);
});

test('room scanner demo: reads every sentence in turn, stops, and works without a voice', async () => {
  const page = await open('demos/room-scanner/');
  await page.evaluate(() => {
    window.spoken = [];
    speechSynthesis.speak = (u) => { window.spoken.push(u.text); u.onstart(); setTimeout(() => u.onend(), 30); };
  });
  await page.getByRole('radio', { name: 'Table' }).check();
  assert.equal(await page.locator('[data-said] li').count(), 0);
  assert.equal(await page.locator('[data-photo] img').evaluate((img) => img.decode().then(() => img.naturalHeight)), 1024);
  await page.getByRole('button', { name: 'Scan' }).click();
  await page.waitForFunction(() => document.querySelector('[data-scan]').textContent === 'Scan' && window.spoken.length);
  const said = await page.evaluate(() => window.spoken);
  assert.equal(said.length, 3);
  assert.equal(said[0], '2 chairs located in front of the camera and towards the bottom of the view, to the left of the camera and towards the bottom of the view.');
  await page.getByRole('checkbox', { name: 'Read aloud' }).uncheck();
  await page.getByRole('button', { name: 'Scan' }).click();
  assert.equal(await page.locator('[data-said] .is-on').count(), 1);
  assert.equal(await page.locator('[data-group="0"].is-on rect').count(), 4, 'both chairs are marked');
  await page.getByRole('button', { name: 'Stop' }).click();
  assert.equal(await page.locator('.is-on').count(), 0);
  assert.equal(await page.evaluate(() => window.spoken.length), 3, 'silent when reading aloud is off');
  await done(page);
});

test('guessing game demo: answers, hints, the end of a game and another language', async () => {
  const page = await open('demos/guess-the-object/', phone);
  const score = () => page.locator('[data-score]').innerText();
  const check = () => page.keyboard.press('Enter');
  const field = (name) => page.getByRole('textbox', { name });
  await page.locator('label', { hasText: 'Living room' }).click();
  assert.equal(await score(), 'Name 2 objects in French.');
  await field('dog').fill('Le Chien');
  await field('couch').fill('table');
  await check();
  assert.equal(await score(), '1 of 2 correct. 1 still open.');
  assert.match(await page.locator('#guess-1-hint').innerText(), /^2 attempts left\. Hint: /);
  assert.equal((await page.locator('#guess-1-hint .guess__hint').innerText()).replace(/[_ ]/g, '').length, 1, 'one letter is revealed');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'guess-1');
  await check();
  assert.equal(await score(), 'Type at least one answer first.');
  await field('couch').fill('CANAPE');
  await check();
  assert.equal(await score(), 'You named every object. Well done!');
  await page.locator('label', { hasText: 'Spanish' }).click();
  for (let i = 0; i < 3; i += 1) { await field('dog').fill('gato'); await field('couch').fill('gato'); await check(); }
  assert.equal(await score(), 'The game is over. You named 0 of 2.');
  assert.match(await page.locator('#guess-0-hint').innerText(), /perro/);
  await done(page);
});

test('fractal demo: click, button, patterns and clear', async () => {
  const page = await open('demos/fractals/', { ...desktop, reducedMotion: 'reduce' });
  const status = () => page.locator('[data-status]').innerText();
  const ink = () => page.locator('canvas').evaluate((c) => c.getContext('2d').getImageData(0, 0, c.width, c.height).data.reduce((n, v, i) => n + (i % 4 === 3 && v > 0), 0));
  assert.equal(await status(), 'Drew 1,093 triangles in 7 levels.');
  const first = await ink();
  assert.ok(first > 1000);
  await page.locator('label', { hasText: 'Tree' }).click();
  await page.locator('canvas').click({ position: { x: 150, y: 250 } });
  assert.equal(await status(), 'Drew 65,535 lines in 16 levels.');
  assert.ok(await ink() > first);
  await page.getByRole('button', { name: 'Clear' }).click();
  assert.equal(await ink(), 0);
  await page.locator('label', { hasText: 'Squares' }).click();
  await page.getByRole('button', { name: 'Draw one at random' }).click();
  assert.equal(await status(), 'Drew 1,365 squares in 6 levels.');
  await page.getByRole('button', { name: 'Clear' }).click();
  await page.locator('canvas').click({ position: { x: 900, y: 250 } });
  await page.setViewportSize({ width: 700, height: 800 });
  await page.waitForTimeout(200);
  assert.ok(await ink() > 500, 'a new size keeps the drawing');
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
  assert.equal(await page.locator('.lines:visible').count(), 0);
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
  await context.close();
});

test('search: typeset passages, shared address, and the way back', async () => {
  const page = await open('math/search/?q=%5Cforall');
  await page.locator('.context .katex').first().waitFor();
  assert.match((await page.locator('.results h2').allTextContents()).join(' '), /digits/);
  assert.equal(await page.locator('.hit-math annotation').first().evaluate((e) => e.textContent.includes('\\forall')), true);

  await page.locator('#q').fill('modular arithmetic');
  await page.waitForURL(/q=modular\+arithmetic/);
  await page.locator('.context').first().waitFor();
  const target = page.locator('.results h2 a').nth(3);
  await target.scrollIntoViewIfNeeded();
  const title = await target.textContent();
  const y = await target.evaluate((e) => e.getBoundingClientRect().top);
  await target.click();
  await page.waitForURL(/math\/.*from=search/);
  assert.equal(await page.locator('h1').textContent(), title);
  await page.getByRole('link', { name: 'Back to the search results' }).click();
  await page.waitForURL(/search\/\?q=modular\+arithmetic/);
  await page.waitForFunction((t) => document.activeElement.textContent === t, title);
  assert.equal(await page.locator('#q').inputValue(), 'modular arithmetic');
  const now = await page.locator('.results h2 a').nth(3).evaluate((e) => e.getBoundingClientRect().top);
  assert.ok(Math.abs(now - y) < 40, `was at ${y}, came back at ${now}`);
  await done(page);
});

test('search: nothing found, and data that does not load', async () => {
  const page = await open('math/search/?q=zzzzqqq');
  await page.getByText('Nothing found').waitFor();
  await page.route('**/proofs.json', (r) => r.abort());
  await page.goto(`${site.url}math/search/?q=prime`);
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
  await done(page);
});

test('keyboard: the skip link comes first, focus is visible, and the theme is remembered', async () => {
  const page = await open('');
  await page.keyboard.press('Tab');
  assert.equal(await focused(page), 'Skip to content');
  await page.keyboard.press('Enter');
  assert.equal(await page.evaluate(() => document.activeElement.id || location.hash.slice(1)), 'main');
  await page.keyboard.press('Tab');
  assert.equal(await focused(page), 'my software projects');
  assert.notEqual(await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle), 'none');
  await page.getByRole('button', { name: 'Dark mode' }).click();
  await page.goto(`${site.url}math/`);
  assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'dark');
  await done(page);
});

test('without JavaScript the proofs, the results and the source can still be read', async () => {
  const page = await open('math/fermat-561/', { ...desktop, javaScriptEnabled: false });
  assert.equal(await page.locator('.margin').first().isVisible(), true);
  assert.equal(await page.locator('#latex pre').first().isVisible(), true);
  assert.equal(await page.locator('.tools').isVisible(), false);
  await page.goto(`${site.url}math/sliding-puzzle/`);
  assert.match(await page.locator('.goals').innerText(), /Cannot be solved[^]*Can be solved[^]*Can be solved/);
  assert.equal(await page.locator('.play__board').isVisible(), false);
  await page.goto(`${site.url}math/circle-regions/`);
  assert.match(await page.locator('.play__out').innerText(), /^31/);
  await page.goto(site.url);
  assert.match(await page.locator('.rink__out').innerText(), /^13%/);
  assert.equal(await page.locator('.rink__controls').isVisible(), false);
  await done(page);
});

test('pictures loaded late do not push the text around', async () => {
  const page = await open('', phone);
  const shift = await page.evaluate(async () => {
    let sum = 0;
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) sum += e.value; }).observe({ type: 'layout-shift', buffered: true });
    for (let y = 0; y < document.body.scrollHeight; y += 400) { scrollTo({ top: y, behavior: 'instant' }); await new Promise((r) => { setTimeout(r, 40); }); }
    return sum;
  });
  await page.waitForFunction(() => [...document.images].every((i) => i.complete && i.naturalWidth > 0));
  assert.ok(shift < 0.05, `layout shift ${shift}`);
  await done(page);
});

