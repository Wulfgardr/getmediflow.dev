import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from 'playwright';

const outputArg = process.argv
  .find((arg) => arg.startsWith('--output='))
  ?.slice(9);
if (!outputArg)
  throw new Error(
    'Usage: node scripts/capture-site.mjs --output=<evidence-directory> [--base=http://127.0.0.1:8776]',
  );
const output = resolve(outputArg);
const base =
  process.argv.find((arg) => arg.startsWith('--base='))?.slice(7) ??
  'http://127.0.0.1:8776';
assert.equal(
  new URL(base).hostname,
  '127.0.0.1',
  'Capture server must be loopback',
);
mkdirSync(output, { recursive: true });
const browser = await chromium.launch({
  channel: 'chrome',
  chromiumSandbox: true,
  headless: true,
});
const results = {
  browser: 'Google Chrome',
  version: browser.version(),
  launch: { channel: 'chrome', chromiumSandbox: true, headless: true },
  base,
  captures: [],
  checks: [],
  errors: [],
  blockedExternalRequests: [],
};
const save = async (page, filename, locator) => {
  const path = resolve(output, filename);
  if (locator) {
    const clip = await locator.evaluate((el) => {
      const rect = el.getBoundingClientRect();
      const y = rect.y + scrollY;
      window.scrollTo(0, Math.max(0, y - 150));
      return {
        x: rect.x + scrollX,
        y,
        width: rect.width,
        height: rect.height,
        scale: 1,
      };
    });
    const cdp = await page.context().newCDPSession(page);
    const result = await cdp.send('Page.captureScreenshot', {
      format: 'png',
      clip,
      captureBeyondViewport: true,
      fromSurface: true,
    });
    writeFileSync(path, Buffer.from(result.data, 'base64'));
    await cdp.detach();
  } else {
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path, fullPage: true });
  }
  results.captures.push(filename);
};
try {
  for (const locale of ['it', 'en'])
    for (const theme of ['light', 'dark'])
      for (const width of [1440, 375]) {
        const context = await browser.newContext({
          viewport: { width, height: 1000 },
          deviceScaleFactor: 1,
          colorScheme: theme,
          reducedMotion: 'reduce',
        });
        await context.route('**/*', (route) => {
          const url = new URL(route.request().url());
          if (url.origin === new URL(base).origin) return route.continue();
          results.blockedExternalRequests.push(url.href);
          return route.abort();
        });
        const page = await context.newPage();
        page.on('pageerror', (error) => results.errors.push(error.message));
        page.on('console', (message) => {
          if (message.type() === 'error') results.errors.push(message.text());
        });
        const development =
          locale === 'it' ? '/come-fatto' : '/en/how-its-made';
        const response = await page.goto(base + development, {
          waitUntil: 'networkidle',
        });
        assert.equal(response.status(), 200);
        await page.evaluate(() => document.fonts.ready);
        assert.equal(
          await page.locator('[data-development-declaration]').count(),
          1,
        );
        assert.equal(await page.locator('[data-usage-chart]').count(), 1);
        assert.equal(await page.locator('html').getAttribute('lang'), locale);
        assert.ok(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          `${development} overflow ${width}`,
        );
        const chart = page.locator('[data-usage-chart]');
        assert.equal(
          await chart.locator('rect').count(),
          new Set(
            JSON.parse(
              readFileSync('public/development/usage.json', 'utf8'),
            ).history.map((row) => row.date.slice(0, 7)),
          ).size *
            new Set(
              JSON.parse(
                readFileSync('public/development/usage.json', 'utf8'),
              ).history.map((row) => row.provider),
            ).size,
        );
        await save(page, `come-fatto-${locale}-${theme}-${width}.png`);
        await save(
          page,
          `token-${locale}-${theme}-${width}.png`,
          page.locator('.usage'),
        );
        const mapResponse = await page.goto(
          base + (locale === 'it' ? '/mappa' : '/en/map'),
          { waitUntil: 'networkidle' },
        );
        assert.equal(mapResponse.status(), 200);
        await page.evaluate(() => document.fonts.ready);
        const data = JSON.parse(
          readFileSync('public/mappa/atlas.json', 'utf8'),
        );
        assert.ok(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          `map overflow ${width}`,
        );
        const paths = page.locator('[data-atlas]');
        for (const flow of data.flows) {
          const row = paths.locator('#percorso-' + flow.id);
          await row.focus();
          await page.keyboard.press('Enter');
          await paths
            .locator('#percorso-' + flow.id + '[aria-current=location]')
            .waitFor({ timeout: 4000 });
          assert.equal(
            await paths.locator('[aria-current=location]').count(),
            1,
          );
          const active = paths.locator('#percorso > section:visible');
          assert.deepEqual(
            await active.locator('h3').allTextContents(),
            flow.nodes.map((n) => n.title[locale]),
          );
          assert.equal(
            await active.locator('h2').innerText(),
            flow.title[locale],
          );
          for (const [i, n] of flow.nodes.entries()) {
            const detail = active.locator('details').nth(i);
            const open = detail.locator('summary');
            await open.focus();
            await page.keyboard.press('Enter');
            const region = detail.locator('.listato');
            assert.ok(await region.isVisible());
            assert.deepEqual(
              await region.locator('code').allTextContents(),
              n.source.fragment,
            );
            assert.equal(
              await detail.locator('a').getAttribute('href'),
              n.source.url,
            );
            assert.ok(
              await page.evaluate(
                () => document.documentElement.scrollWidth <= innerWidth,
              ),
            );
            await page.keyboard.press('Enter');
            assert.equal(await region.isVisible(), false);
          }
          assert.ok(
            await page.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth,
            ),
            `path overflow ${flow.id} ${width}`,
          );
          await save(
            page,
            `path-${flow.id}-${locale}-${theme}-${width}.png`,
            paths,
          );
        }
        assert.equal(
          await page.evaluate(() => document.getAnimations().length),
          0,
          'Reduced motion must keep the map still',
        );
        assert.deepEqual(
          await page.locator('[data-structure] h3').allTextContents(),
          data.structures.map((node) => node.title[locale]),
        );
        const area = page.locator('#area-voice');
        await area.locator('summary').focus();
        await page.keyboard.press('Enter');
        assert.ok(await area.locator('.percorsi a').first().isVisible());
        await save(page, `area-${locale}-${theme}-${width}.png`, area);
        results.checks.push({
          locale,
          theme,
          width,
          declarations: true,
          overflow: false,
          keyboard: true,
          sourceLinks: true,
          flowSwitch: true,
          reducedMotion: true,
        });
        await context.close();
      }
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    reducedMotion: 'no-preference',
    colorScheme: 'light',
  });
  await context.route('**/*', (route) =>
    new URL(route.request().url()).origin === new URL(base).origin
      ? route.continue()
      : route.abort(),
  );
  const page = await context.newPage();
  await page.goto(base + '/mappa', { waitUntil: 'networkidle' });
  const search = page.getByRole('searchbox');
  await search.fill('impossibile0000');
  assert.equal(await page.locator('[data-structure]:visible').count(), 0);
  await page.locator('.tutti').click();
  assert.equal(await page.locator('[data-structure]:visible').count(), 15);
  await search.fill('voce');
  const matched = await page.locator('[data-structure]:visible').count();
  assert.ok(matched > 0 && matched < 15);
  await page.goto(base + '/mappa#area-voice');
  await page.locator('#area-voice[open]').waitFor({ timeout: 4000 });
  await page.goto(base + '/mappa#percorso-chat');
  await page
    .locator('#percorso-chat[aria-current=location]')
    .waitFor({ timeout: 4000 });
  const themeControl = page.getByRole('button', { name: 'Cambia aspetto' });
  const shell = page.locator('.edizione');
  const light = await shell.evaluate(
    (el) => getComputedStyle(el).backgroundColor,
  );
  await themeControl.click();
  await themeControl.click();
  assert.equal(await shell.getAttribute('data-theme'), 'dark');
  assert.notEqual(
    await shell.evaluate((el) => getComputedStyle(el).backgroundColor),
    light,
  );
  await page.setViewportSize({ width: 720, height: 1000 });
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
    '200% equivalent CSS viewport must fit',
  );
  results.checks.push({
    topicsSearch: true,
    sourceLines: true,
    explicitTheme: true,
    narrowDesktop: true,
  });
  for (const [path, development, map] of [
    ['/', '/come-fatto', '/mappa'],
    ['/en', '/en/how-its-made', '/en/map'],
  ]) {
    await page.goto(base + path, { waitUntil: 'networkidle' });
    for (const [region, href] of [
      ['main', map + '#percorso-entry'],
      ['footer', development],
      ['header', map],
    ])
      assert.ok(
        (await page.locator(`${region} a[href="${href}"]`).count()) > 0,
        `${path}: ${region} must link ${href}`,
      );
  }
  results.checks.push({ homeAndNavigationLinks: true });
  await context.close();
  assert.deepEqual(results.errors, []);
  assert.deepEqual(results.blockedExternalRequests, []);
  console.log(
    JSON.stringify(
      {
        captures: results.captures.length,
        matrix: results.checks,
        errors: results.errors,
      },
      null,
      2,
    ),
  );
} finally {
  writeFileSync(
    resolve(output, 'browser-results.json'),
    JSON.stringify(results, null, 2) + '\n',
  );
  await browser.close();
}
