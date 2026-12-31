import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { chromium } from 'playwright';

const [directory, base = 'http://127.0.0.1:8845'] = process.argv.slice(2);
assert.ok(
  directory,
  'Usage: node scripts/capture-home.mjs <evidence-dir> [base-url]',
);
assert.equal(new URL(base).hostname, '127.0.0.1');
const output = resolve(directory);
await mkdir(output, { recursive: true });
const browser = await chromium.launch({
  channel: 'chrome',
  chromiumSandbox: true,
});
const report = [];
const checked = new Set();
const routes = {
  it: [
    '/',
    '/scheda',
    '/progetto',
    '/novita',
    '/mappa',
    '/come-fatto',
    '/come-e-fatto',
    '/prototipo',
    '/404',
  ],
  en: [
    '/en',
    '/en/record',
    '/en/project',
    '/en/changes',
    '/en/map',
    '/en/how-its-made',
    '/en/simulation',
    '/en/404',
  ],
};
const suites = Object.entries(routes).flatMap(([locale, paths]) =>
  ['light', 'dark'].flatMap((colorScheme) =>
    [1440, 820, 375].flatMap((width) =>
      ['no-preference', 'reduce'].map((reducedMotion) => ({
        locale,
        paths,
        colorScheme,
        width,
        reducedMotion,
      })),
    ),
  ),
);
let failed = false;

async function run({ locale, paths, colorScheme, width, reducedMotion }) {
  const results = {
    locale,
    width,
    colorScheme,
    reducedMotion,
    errors: [],
    captures: [],
  };
  report.push(results);
  const context = await browser.newContext({
    viewport: { width, height: 900 },
    colorScheme,
    reducedMotion,
    serviceWorkers: 'block',
  });
  const page = await context.newPage();
  page.on('pageerror', (error) => results.errors.push(String(error)));
  page.on('console', (message) => {
    if (
      message.type() === 'error' &&
      !message.text().includes('404 (Not Found)')
    )
      results.errors.push(message.text());
  });
  await context.addInitScript(() => {
    globalThis.siteCsp = [];
    document.addEventListener('securitypolicyviolation', (event) =>
      globalThis.siteCsp.push(event.effectiveDirective),
    );
  });
  await context.route('**/*', (route) =>
    new URL(route.request().url()).origin === base
      ? route.continue()
      : route.abort(),
  );

  async function load(path) {
    const response = await page.goto(base + path, { waitUntil: 'networkidle' });
    assert.equal(response?.status(), path.endsWith('404') ? 404 : 200, path);
    assert.equal(await page.locator('html').getAttribute('lang'), locale);
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    const links = await page
      .locator('a[href]')
      .evaluateAll((links) => links.map((link) => link.href));
    for (const href of links) {
      const url = new URL(href);
      if (url.origin !== base || checked.has(href)) continue;
      checked.add(href);
      const status = url.pathname.endsWith('404') ? 404 : 200;
      assert.equal((await context.request.get(href)).status(), status, href);
    }
  }

  async function capture(slug, chapter) {
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      'Horizontal overflow',
    );
    assert.deepEqual(
      await page.evaluate(() => globalThis.siteCsp),
      [],
      'CSP violations',
    );
    const marker = reducedMotion === 'reduce' ? '-ridotto' : '';
    const file = `${locale}-${width}-${colorScheme}${marker}-${slug}.png`;
    if (chapter) {
      const clip = await chapter.evaluate((element) => {
        const { x, y, width, height } = element.getBoundingClientRect();
        return { x: x + scrollX, y: y + scrollY, width, height, scale: 1 };
      });
      const client = await context.newCDPSession(page);
      try {
        const { data } = await client.send('Page.captureScreenshot', {
          clip,
          captureBeyondViewport: true,
        });
        await writeFile(join(output, file), Buffer.from(data, 'base64'));
      } finally {
        await client.detach();
      }
    } else
      await page.screenshot({ path: join(output, file), animations: 'allow' });
    results.captures.push(file);
  }

  async function waitFor(check, message) {
    const deadline = Date.now() + 9000;
    do {
      if (await check()) return;
      await new Promise((resolve) => setTimeout(resolve, 35));
    } while (Date.now() < deadline);
    throw new Error(message);
  }

  async function loadImage(image) {
    await image.scrollIntoViewIfNeeded();
    await waitFor(
      () => image.evaluate((node) => node.complete && node.naturalWidth > 0),
      'Visible product image did not load',
    );
    await image.evaluate((node) => node.decode());
  }

  try {
    await load(paths[0]);
    const root = page.locator('.edizione');
    const it = locale === 'it';
    const select = page.locator('#selettore');
    const head = page.locator('#storia');
    await page
      .locator('.teatro :is(.schedario-pronto canvas,.impronta)')
      .first()
      .waitFor({ state: 'visible' });
    assert.equal(await select.inputValue(), '4');
    assert.equal(await select.locator('option').count(), 9);
    assert.ok((await head.textContent()).includes('Laura Pisano'));
    await capture('apertura');
    await page.locator('[data-verso="-1"]').focus();
    await page.keyboard.press('Enter');
    await waitFor(
      async () => (await select.inputValue()) === '3',
      'Next sheet',
    );
    await page.locator('[data-verso="1"]').focus();
    await page.keyboard.press('Space');
    await waitFor(
      async () => (await select.inputValue()) === '4',
      'Previous sheet',
    );
    const expected = [
      'terapia',
      'telefonata',
      'accesso',
      'esami',
      'visita',
      'problemi',
      'problemi',
      'problemi',
      'problemi',
    ];
    for (const [i, target] of expected.entries()) {
      await select.selectOption(String(i));
      const href = await page
        .locator('.decisione .azione')
        .getAttribute('href');
      assert.equal(href, paths[1] + '#' + target);
      if (i === 1 || i === 2)
        assert.ok(
          (await head.textContent()).includes(i === 1 ? '16:00' : '10:00'),
        );
      assert.equal(
        await page.locator('[data-verso="1"]').getAttribute('aria-disabled'),
        String(i === 8),
      );
      assert.equal(
        await page.locator('[data-verso="-1"]').getAttribute('aria-disabled'),
        String(i === 0),
      );
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
    }
    await select.selectOption('4');
    const channels = page.locator('.entrate button');
    for (const [i, target] of [
      'percorso-entry',
      'area-voice',
      'percorso-document',
      'percorso-chat',
    ].entries()) {
      await channels.nth(i).focus();
      await page.keyboard.press('Space');
      await waitFor(
        async () =>
          (await channels.nth(i).getAttribute('aria-pressed')) === 'true',
        'Keyboard selection',
      );
      assert.equal(
        await page.locator('#scelta a').getAttribute('href'),
        (it ? '/mappa#' : '/en/map#') + target,
      );
    }
    await channels.first().click();
    assert.equal(
      await page.locator('main a[href*="#percorso-entry"]').count(),
      1,
    );
    const chart = page.locator('.scheda-vera img:visible');
    await loadImage(chart);
    assert.equal(
      await chart.getAttribute('src'),
      '/discesa/scheda-' +
        (width <= 760 ? 'mobile-' : '') +
        colorScheme +
        '.webp',
    );
    const checkZoom = async (scope) => {
      const button = scope.locator('.fotografia:visible');
      const target = await button.locator('img:visible').getAttribute('src');
      await button.focus();
      await page.keyboard.press('Enter');
      const modal = scope.locator('dialog[open]');
      const image = modal.locator('img:visible');
      await image.waitFor({ timeout: 3000 });
      assert.equal(await image.getAttribute('src'), target);
      await image.evaluate((node) => node.decode());
      await modal.locator('button').first().click();
      assert.ok(
        await modal
          .locator('.originale')
          .evaluate(
            (view) =>
              view.scrollHeight <= view.clientHeight + 1 &&
              view.scrollWidth <= view.clientWidth + 1,
          ),
        'Full screen must fit in the dialog',
      );
      await page.keyboard.press('Escape');
      assert.equal(await modal.count(), 0);
      assert.ok(
        await button.evaluate((element) => element === document.activeElement),
      );
    };
    await checkZoom(page.locator('.scheda-vera'));
    const duo = page.locator('.duo');
    await duo.scrollIntoViewIfNeeded();
    assert.equal(await duo.getAttribute('data-stato'), 'aperto');
    const options = duo.locator('fieldset');
    const selected = async (group, index) => {
      const choice = options.nth(group).getByRole('button').nth(index);
      await choice.focus();
      await page.keyboard.press('Space');
      await choice
        .and(page.locator('[aria-pressed=true]'))
        .waitFor({ timeout: 3000 });
    };
    const seen = new Set();
    for (const [section, pose] of [
      ['scheda', 'aperto'],
      ['terapie', 'aperto'],
      ['terapie', 'chiuso'],
      ['scheda', 'chiuso'],
      ['scheda', 'aperto'],
    ]) {
      if ((await duo.getAttribute('data-sezione')) !== section)
        await selected(0, section === 'terapie' ? 1 : 0);
      if ((await duo.getAttribute('data-stato')) !== pose)
        await selected(1, pose === 'aperto' ? 0 : 1);
      assert.equal(await duo.getAttribute('data-stato'), pose);
      assert.equal(await duo.getAttribute('data-sezione'), section);
      const screen = duo.locator('img:visible');
      await loadImage(screen);
      const name = 'duo-' + pose + '-' + section;
      assert.equal(
        await screen.getAttribute('src'),
        '/discesa/' + name + '-' + colorScheme + '.webp',
      );
      assert.ok(
        await screen.evaluate(
          (img) =>
            Math.abs(
              (img.offsetWidth * img.naturalHeight) / img.naturalWidth -
                img.offsetHeight,
            ) < 1.6,
        ),
        'Uncropped Duo screenshot',
      );
      if (!seen.has(name)) await capture(name, duo);
      seen.add(name);
    }
    await checkZoom(duo);
    assert.equal(
      await root
        .locator('#testata nav a')
        .evaluateAll((nodes) => new Set(nodes.map((a) => a.offsetTop)).size),
      1,
      'Single navigation row',
    );
    for (const section of await page
      .locator('main>section[id]:not(#giornata)')
      .all())
      await capture(await section.getAttribute('id'), section);
    await select.selectOption('1');
    await page.locator('.decisione .azione').click();
    await page
      .locator('#telefonata[aria-current=location]')
      .waitFor({ timeout: 6000 });
    assert.equal(new URL(page.url()).hash, '#telefonata');
    for (const id of [
      'problemi',
      'visita',
      'esami',
      'terapia',
      'telefonata',
      'accesso',
    ]) {
      await page.locator('#' + id).click();
      await page
        .locator('#' + id + '[aria-current=location]')
        .waitFor({ timeout: 4000 });
      const photo = page.locator('figure .cattura img');
      await loadImage(photo);
      assert.equal(
        await photo.evaluate((n) => new URL(n.currentSrc).pathname),
        '/scheda/' + id + (width <= 680 ? '-390' : '') + '.png',
      );
    }
    const zoom = page.locator('.soprafoto button');
    await zoom.focus();
    await page.keyboard.press('Enter');
    const photoDialog = page.locator('.cartella dialog[open]');
    await photoDialog.locator('button').first().click();
    assert.equal(
      await photoDialog.locator('.ingrandimento').getAttribute('data-grande'),
      'true',
    );
    await page.keyboard.press('Escape');
    assert.equal(await photoDialog.count(), 0);
    assert.ok(await zoom.evaluate((el) => document.activeElement === el));
    await load(paths[0]);
    if (reducedMotion === 'no-preference') {
      for (const theme of ['light', 'dark']) {
        await page.locator('header button').click();
        assert.equal(await root.getAttribute('data-theme'), theme);
      }
      for (const path of paths.slice(1)) {
        await load(path);
        await capture(
          path.replace(/^\//, '').replace(/\/$/, '').replaceAll('/', '-'),
        );
      }
    }
  } catch (error) {
    results.errors.push(error.stack);
  } finally {
    await context.close();
  }
  failed ||= results.errors.length > 0;
  console.log(
    JSON.stringify({ ...results, captures: results.captures.length }),
  );
}

try {
  for (let index = 0; index < suites.length; index += 4) {
    await Promise.all(suites.slice(index, index + 4).map(run));
  }
} finally {
  await browser.close();
  await writeFile(
    join(output, 'esiti.json'),
    JSON.stringify(
      { browser: browser.version(), checkedLinks: [...checked], report },
      null,
      2,
    ) + '\n',
  );
}
if (failed) process.exitCode = 1;
