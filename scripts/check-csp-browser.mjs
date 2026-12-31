import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { chromium } from 'playwright';
import { simulationCopy } from '../app/simulation-copy.ts';

const argument = (name) =>
  process.argv
    .find((value) => value.startsWith(`--${name}=`))
    ?.slice(name.length + 3);
const base = argument('base') ?? 'http://127.0.0.1:8776';
const output = resolve(argument('out') ?? 'csp-report');
mkdirSync(output, { recursive: true });
const origin = new URL(base).origin;

const browser = await chromium.launch({
  channel: 'chrome',
  chromiumSandbox: true,
});
const report = { base, browser: browser.version(), runs: [], errors: [] };
try {
  for (const theme of ['light', 'dark'])
    for (const [locale, home, simulation] of [
      ['it', '/', '/prototipo'],
      ['en', '/en', '/en/simulation'],
    ]) {
      const context = await browser.newContext({
        viewport: { width: 1440, height: 900 },
        colorScheme: theme,
        serviceWorkers: 'block',
      });
      await context.route('**/*', (route) =>
        new URL(route.request().url()).origin === origin
          ? route.continue()
          : route.abort(),
      );
      await context.addInitScript(() => {
        globalThis.cspViolations = [];
        document.addEventListener('securitypolicyviolation', (event) =>
          globalThis.cspViolations.push({
            directive: event.effectiveDirective,
            blocked: event.blockedURI,
            sample: event.sample,
            disposition: event.disposition,
          }),
        );
      });
      const page = await context.newPage();
      const run = {
        theme,
        locale,
        pages: [],
        probe: null,
        journey: false,
        errors: [],
      };
      page.on('pageerror', (error) => run.errors.push(String(error)));
      const response = await page.goto(base + home, {
        waitUntil: 'networkidle',
      });
      const headers = response.headers();
      run.pages.push({
        path: home,
        status: response.status(),
        headerPolicy: headers['content-security-policy'] ?? null,
        metaPolicy: await page
          .locator('meta[http-equiv="Content-Security-Policy"]')
          .getAttribute('content'),
      });
      const simulationLink = page.locator(`main a[href="${simulation}"]`);
      await simulationLink.first().click();
      await page.waitForURL(
        (url) => url.pathname.replace(/\/$/, '') === simulation,
      );
      await page.waitForLoadState('networkidle');
      run.pages.push({
        path: simulation,
        navigationFromHome: true,
        metaPolicy: await page
          .locator('meta[http-equiv="Content-Security-Policy"]')
          .getAttribute('content'),
      });
      const words = simulationCopy[locale];
      const screen = page.locator('.simulation-screen');
      const controls = page.locator('.simulation-sheet .simulation-controls');
      await screen
        .getByRole('button', { name: words.newEntry, exact: true })
        .click();
      await controls
        .getByRole('button', { name: words.review, exact: true })
        .click();
      await controls
        .getByRole('button', { name: words.register, exact: true })
        .click();
      await page.locator('.sim-fresh').waitFor();
      await page.locator('.theme-control').click();
      run.journey = true;
      run.probe = await page.evaluate(async () => {
        const before = globalThis.cspViolations.length;
        globalThis.cspProbeRan = false;
        const script = document.createElement('script');
        script.textContent = 'globalThis.cspProbeRan = true;';
        document.head.append(script);
        await new Promise((done) => setTimeout(done, 100));
        const found = globalThis.cspViolations.slice(before);
        globalThis.cspViolations.splice(before);
        return {
          inlineScriptRan: globalThis.cspProbeRan,
          violation: found[0] ?? null,
        };
      });
      run.violations = await page.evaluate(() => globalThis.cspViolations);
      await page.screenshot({ path: join(output, `${locale}-${theme}.png`) });
      report.runs.push(run);
      await context.close();
    }
} catch (error) {
  report.errors.push(String(error));
} finally {
  await browser.close();
  writeFileSync(
    join(output, 'csp.json'),
    JSON.stringify(report, null, 2) + '\n',
  );
}
for (const run of report.runs) {
  assert.ok(
    run.pages[0].metaPolicy,
    `${run.locale} ${run.theme}: manca la policy nel documento`,
  );
  assert.equal(
    run.probe.inlineScriptRan,
    false,
    `${run.locale} ${run.theme}: la policy non blocca uno script iniettato`,
  );
  assert.equal(run.probe.violation?.directive, 'script-src-elem');
  assert.deepEqual(
    run.violations,
    [],
    `${run.locale} ${run.theme}: violazioni nella navigazione ordinaria`,
  );
  assert.deepEqual(run.errors, []);
}
assert.deepEqual(report.errors, []);
console.log(
  `${report.runs.length} percorsi su ${base}: policy nel documento ${report.runs.every((run) => run.pages[0].metaPolicy) ? 'presente' : 'assente'}, header ${report.runs.some((run) => run.pages[0].headerPolicy) ? 'presente' : 'assente'}, nessuna violazione, script iniettato bloccato`,
);
