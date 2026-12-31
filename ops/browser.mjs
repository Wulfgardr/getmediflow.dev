import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import assert from 'node:assert/strict';
import { origin } from './pages.mjs';

const base = process.argv[2] || 'http://127.0.0.1:8767';
assert.ok(
  [origin, 'http://127.0.0.1:8767', 'http://127.0.0.1:8789'].includes(base) ||
    /^https:\/\/(?:[a-z0-9-]+-)?getmediflow-dev\.leopg\.workers\.dev$/.test(
      base,
    ),
);
const folder = process.argv.slice(3).find((arg) => !arg.startsWith('--'));
const direct = process.argv.includes('--direct');
if (folder) mkdirSync(folder, { recursive: true });
const server = process.argv[2]
  ? null
  : spawn(
      process.execPath,
      ['scripts/serve-static.mjs', '--root=release', '--port=8767'],
      { stdio: ['ignore', 'pipe', 'inherit'] },
    );
let browser;
try {
  if (server)
    await Promise.race([
      once(server.stdout, 'data'),
      once(server, 'exit').then(() => {
        throw Error('Avvio server locale');
      }),
    ]);
  browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    chromiumSandbox: true,
    args: direct ? ['--no-proxy-server'] : [],
  });
  const errors = [];
  for (const [width, lang, colorScheme] of [
    [390, 'it', 'light'],
    [1440, 'en', 'dark'],
    [320, 'en', 'light'],
    [1280, 'it', 'dark'],
  ]) {
    const phone = width < 600,
      it = lang === 'it';
    const c = await browser.newContext({
      viewport: { width, height: phone ? 844 : 900 },
      deviceScaleFactor: phone ? 2 : 1,
      locale: it ? 'it-IT' : 'en-GB',
      hasTouch: phone,
      isMobile: phone,
      serviceWorkers: 'block',
      colorScheme,
      reducedMotion: width === 1440 ? 'no-preference' : 'reduce',
    });
    await c.route('**/*', (r) => {
      const url = new URL(r.request().url());
      if (url.origin === base || ['data:', 'blob:'].includes(url.protocol))
        return r.continue();
      errors.push('Risorsa esterna ' + url.hostname);
      return r.abort();
    });
    await c.addInitScript({ path: 'node_modules/axe-core/axe.min.js' });
    if (width === 320)
      await c.addInitScript(() => {
        const orig = Object.getOwnPropertyDescriptor(
          HTMLCanvasElement.prototype,
          'getContext',
        ).value;
        HTMLCanvasElement.prototype.getContext = function (t, ...a) {
          return t.startsWith('webgl') ? null : orig.call(this, t, ...a);
        };
      });
    const p = await c.newPage();
    p.setDefaultTimeout(18000);
    p.on('pageerror', (e) => errors.push(e.message.slice(0, 135)));
    p.on('response', (r) => {
      if (r.status() >= 400)
        errors.push(r.status() + ' ' + new URL(r.url()).pathname);
    });
    const audit = async (tag) => {
      await p.locator('main h1').first().waitFor();
      await p.evaluate(async () => {
        await document.fonts.ready;
        await new Promise((r) =>
          requestAnimationFrame(() => requestAnimationFrame(r)),
        );
      });
      const a = await p.evaluate(async () => {
        const results = await window.axe.run(document, {
          runOnly: {
            type: 'tag',
            values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'],
          },
        });
        return {
          language: document.documentElement.lang,
          overflow: document.documentElement.scrollWidth - innerWidth,
          violations: results.violations.map((v) => [v.id, v.nodes[0]?.target]),
        };
      });
      if (folder)
        await p.screenshot({
          path: folder + '/' + width + '-' + lang + '-' + tag + '.png',
          animations: 'disabled',
        });
      assert.equal(a.language, lang);
      assert.equal(a.overflow, 0, tag + ' overflow ' + width);
      assert.deepEqual(
        a.violations,
        [],
        tag + ' ' + width + ' ' + JSON.stringify(a.violations),
      );
    };
    const nav = async (path) => {
      const r = await p.goto(base + path, {
        waitUntil: 'networkidle',
        timeout: 55000,
      });
      assert.equal(r.status(), 200, path);
    };
    await nav(it ? '/' : '/en');
    await p.locator('.teatro :is(canvas, .impronta)').first().waitFor();
    await audit('home');
    const select = p.locator('#selettore');
    await select.selectOption('1');
    const cta = p.locator('.decisione .azione');
    await p.locator('.decisione .azione[href$="#telefonata"]').waitFor();
    await cta.press('Enter');
    await p.locator('#telefonata[aria-current=location]').waitFor();
    assert.equal(new URL(p.url()).hash, '#telefonata');
    const image = p.locator('figure .cattura img');
    assert.equal(
      await image.evaluate(async (t) => {
        await t.decode();
        return new URL(t.currentSrc).pathname;
      }),
      '/scheda/telefonata' + (phone ? '-390' : '') + '.png',
    );
    await audit('scheda');
    const show = p.locator('.soprafoto button');
    await show.press('Enter');
    await p.locator('dialog[open] img').waitFor();
    await p.keyboard.press('Escape');
    assert.ok(await show.evaluate((t) => t === document.activeElement));
    const mapPath = it ? '/mappa' : '/en/map';
    if (width === 390 || width === 1440) {
      for (const link of [
        mapPath + '?_test=1#_R_qdi_-panel',
        (it ? '/come-fatto' : '/en/how-its-made') + '?_test=1#_R_3idi_-panel',
      ]) {
        await p.goto(base + link, { waitUntil: 'commit' });
        await p.waitForURL(base + mapPath + '?_test=1#area-documents', {
          waitUntil: 'domcontentloaded',
        });
        await p.locator('#area-documents[open]').waitFor();
        await p.waitForFunction(() => {
          const box = document
            .getElementById('area-documents')
            .getBoundingClientRect();
          return box.top >= -12 && box.top < innerHeight;
        });
      }
      console.log(
        'Dettaglio documenti raggiunto anche dai due vecchi URL',
        lang,
      );
    }
    await nav(mapPath);
    await audit('mappa');
    const last = p.locator('.gesti a').last();
    await last.press('Enter');
    await p.locator('.gesti a[aria-current="location"]:last-child').waitFor();
    const search = p.locator('input[aria-controls="elenco-aree"]');
    await search.fill('zzznessunrisultatozzz');
    await p.locator('button.tutti').press('Enter');
    await p.waitForFunction(
      () =>
        document.querySelectorAll('#elenco-aree details:not([hidden])')
          .length === 15,
    );
    await nav(it ? '/progetto' : '/en/project');
    await audit('progetto');
    await c.close();
    console.log(base, width, lang, colorScheme, '4 pagine verificate');
  }
  assert.deepEqual(errors, []);
} finally {
  await browser?.close();
  if (server && server.exitCode === null) {
    server.kill();
    await once(server, 'exit');
  }
}
