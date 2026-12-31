import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from 'playwright';
import { simulationCopy, steps } from '../app/simulation-copy.ts';

const output = resolve(process.argv[2]);
mkdirSync(output, { recursive: true });
const base =
  process.argv.find((arg) => arg.startsWith('--base='))?.slice(7) ??
  'http://127.0.0.1:8776';
assert.equal(new URL(base).hostname, '127.0.0.1');
const journeys = [
  ['/prototipo', 'prototipo', 'it'],
  ['/en/simulation', 'simulation', 'en'],
];
const pages = process.argv.includes('--simulation-only')
  ? journeys
  : [
      ['/', 'home'],
      ['/novita', 'novita'],
      ...journeys,
      ['/come-fatto', 'come-fatto'],
      ['/404', '404'],
    ];
const browser = await chromium.launch({
  channel: 'chrome',
  chromiumSandbox: true,
});
const results = {
  browser: browser.version(),
  captures: [],
  checks: [],
  errors: [],
};
try {
  for (const width of [375, 1440])
    for (const theme of ['light', 'dark']) {
      const context = await browser.newContext({
        viewport: { width, height: width === 375 ? 812 : 900 },
        colorScheme: theme,
        reducedMotion: 'reduce',
        serviceWorkers: 'block',
      });
      await context.route('**/*', (route) =>
        new URL(route.request().url()).origin === base
          ? route.continue()
          : route.abort(),
      );
      const page = await context.newPage();
      page.on('pageerror', (error) => results.errors.push(String(error)));
      for (const [path, slug, locale] of pages) {
        const response = await page.goto(base + path, {
          waitUntil: 'networkidle',
        });
        assert.equal(response.status(), path === '/404' ? 404 : 200);
        await page.evaluate(async () => {
          await document.fonts.ready;
          for (let y = 0; y < document.body.scrollHeight; y += 600)
            window.scrollTo(0, y);
          window.scrollTo(0, 0);
        });
        await page.waitForTimeout(300);
        assert.ok(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          `Overflow ${path} ${width}`,
        );
        const save = async (name) => {
          const file = `${name}-${width}-${theme}.png`;
          await page.screenshot({
            path: resolve(output, file),
            fullPage: true,
            animations: 'disabled',
          });
          results.captures.push({
            file,
            path,
            viewport: `${width}×${width === 375 ? 812 : 900}`,
            theme,
          });
        };
        if (locale) {
          const words = simulationCopy[locale];
          const workspace = page.locator('.simulation-workspace');
          const screen = workspace.locator('.simulation-screen');
          const sheet = workspace.locator('.simulation-sheet');
          const header = workspace.locator('.sim-record-header');
          const diary = workspace.locator('.sim-diary');
          const focusedText = () =>
            page.evaluate(() => document.activeElement?.textContent?.trim());
          const controls = sheet.locator('.simulation-controls');
          const note = sheet.getByRole('textbox', { name: words.draftLabel });
          const button = (scope, name) =>
            scope.getByRole('button', { name, exact: true });
          const labels = steps.map(
            (step, index) => `${index + 1} · ${words.stepLabels[step]}`,
          );
          const shown = async (stage, actions) => {
            await screen.and(page.locator(`[data-stage="${stage}"]`)).waitFor();
            assert.ok(
              await page.evaluate(
                () => document.documentElement.scrollWidth <= innerWidth,
              ),
              `${path} ${width} ${stage}: horizontal overflow`,
            );
            if (stage === 'record') {
              assert.equal(await sheet.count(), 0);
              return;
            }
            assert.deepEqual(
              await sheet.locator('.simulation-steps li').allTextContents(),
              labels,
            );
            assert.equal(
              await sheet.locator('[aria-current="step"]').textContent(),
              labels[steps.indexOf(stage)],
            );
            assert.deepEqual(
              await controls.getByRole('button').allTextContents(),
              actions,
            );
            await page
              .waitForFunction(
                () => document.activeElement?.id === 'simulation-step',
                undefined,
                { timeout: 2000 },
              )
              .catch(() => {
                throw new Error(
                  `${path} ${width} ${stage}: focus on the composer heading`,
                );
              });
          };
          const sidebar = await workspace
            .locator('.simulation-sidebar')
            .isVisible();
          const tabbar = await workspace
            .locator('.simulation-tabbar')
            .isVisible();
          assert.equal(sidebar, width > 700, `${path} ${width}: sidebar`);
          assert.equal(tabbar, width <= 700, `${path} ${width}: tab bar`);
          assert.equal(await page.locator('html').getAttribute('lang'), locale);
          await shown('record');
          const destinations =
            width > 700
              ? '.simulation-sidebar li'
              : '.simulation-tabbar > span';
          assert.deepEqual(
            await workspace.locator(destinations).allTextContents(),
            width > 700
              ? Object.values(words.areas)
              : [...Object.values(words.areas).slice(0, 3), words.more],
          );
          for (const target of ['access', 'phone']) {
            await workspace
              .locator('.sim-links a[href="#' + target + '"]')
              .click();
            await workspace
              .locator('#' + target + ':target')
              .waitFor({ timeout: 2000 });
            assert.equal(
              await page.evaluate(() => document.activeElement.id),
              target,
            );
          }
          await page.evaluate(() => {
            history.replaceState(null, '', location.pathname);
            window.scrollTo(0, 0);
          });
          await save(`${slug}-scheda`);

          const site = page.locator('.site');
          const panel = () =>
            workspace
              .locator('.sim-island')
              .first()
              .evaluate((el) => getComputedStyle(el).backgroundColor);
          const themeControl = page.locator('.theme-control');
          await themeControl.focus();
          const colours = {};
          for (const expected of ['light', 'dark', 'system']) {
            await page.keyboard.press('Enter');
            assert.equal(await site.getAttribute('data-theme'), expected);
            colours[expected] = await panel();
          }
          assert.notEqual(
            colours.light,
            colours.dark,
            `${path} ${width}: theme switch`,
          );
          assert.equal(
            colours.system,
            colours[theme === 'dark' ? 'dark' : 'light'],
          );

          await button(screen, words.newEntry).focus();
          await page.keyboard.press('Enter');
          await shown('write', [words.review]);
          assert.equal(await note.inputValue(), words.initialDraft);
          await save(`${slug}-scrivi`);

          await note.fill('   ');
          await button(controls, words.review).click();
          await shown('review', [words.previous, words.register]);
          assert.ok(await button(controls, words.register).isDisabled());
          assert.equal(
            await sheet.getByRole('blockquote').textContent(),
            words.emptyDraft,
          );
          await button(controls, words.previous).click();
          await shown('write', [words.review]);
          assert.equal(await note.inputValue(), '   ');

          const edited = words.initialDraft.replace('. ', '.\n');
          await note.focus();
          await page.keyboard.press('ControlOrMeta+A');
          await page.keyboard.type(edited);
          await page.keyboard.press('Tab');
          assert.equal(
            await focusedText(),
            words.review,
            `${path} ${width}: Tab to Review`,
          );
          await page.keyboard.press('Enter');
          await shown('review', [words.previous, words.register]);
          assert.equal(
            await sheet.getByRole('blockquote').textContent(),
            edited,
          );
          await save(`${slug}-rivedi`);
          await page.keyboard.press('Tab');
          await page.keyboard.press('Tab');
          assert.equal(
            await focusedText(),
            words.register,
            `${path} ${width}: Tab to Confirm`,
          );
          await page.keyboard.press('Enter');
          await shown('registered', [words.restart]);
          assert.equal(
            await sheet.locator('output').textContent(),
            words.registeredStatus,
          );
          assert.equal(
            await diary.locator('.sim-fresh p').textContent(),
            edited,
          );
          await save(`${slug}-registrata`);

          await button(header, words.closeEntry).click();
          await shown('record');
          assert.equal(await diary.locator('li').count(), 4);
          assert.equal(
            await diary.locator('li').first().locator('p').textContent(),
            edited,
          );
          assert.ok(
            (await workspace.locator('.sim-change').textContent()).includes(
              words.entries(4),
            ),
            `${path} ${width}: diary count`,
          );
          await save(`${slug}-diario`);

          await button(screen, words.newEntry).click();
          await shown('write', [words.review]);
          assert.equal(await note.inputValue(), words.initialDraft);
          await note.fill('Bozza da riprendere');
          await button(header, words.closeEntry).click();
          await shown('record');
          await button(screen, words.newEntry).click();
          await shown('write', [words.review]);
          assert.equal(await note.inputValue(), 'Bozza da riprendere');
          await button(controls, words.review).click();
          await button(controls, words.register).click();
          await shown('registered', [words.restart]);
          await button(controls, words.restart).click();
          await shown('record');
          assert.equal(await diary.locator('.sim-fresh').count(), 0);
          await page
            .waitForFunction(
              (label) => document.activeElement?.textContent?.trim() === label,
              words.newEntry,
              { timeout: 2000 },
            )
            .catch(() => {
              throw new Error(`${path} ${width}: focus back on New entry`);
            });
          await button(screen, words.newEntry).click();
          await note.fill(edited);
          await page.reload();
          await shown('record');
          assert.equal(await diary.locator('li').count(), 3);
          results.checks.push(
            `${path} ${width} ${theme}: theme switch by keyboard (light, dark, system), record → New entry (keyboard) → Write → Review → Recorded (keyboard), entry found in the diary, empty draft blocked, back, close keeps the draft, restart and reload`,
          );
          continue;
        }
        if (path === '/') await page.locator('#visita').waitFor();
        await save(slug);
        results.checks.push(
          `${path} ${width} ${theme}: status, rendering, overflow OK`,
        );
      }
      await context.close();
    }
  assert.deepEqual(results.errors, []);
} finally {
  await browser.close();
  writeFileSync(
    resolve(output, 'browser-results.json'),
    JSON.stringify(results, null, 2),
  );
  writeFileSync(
    resolve(output, 'INDICE.md'),
    '# Catture getmediflow\n\n| File | Pagina | Viewport | Tema |\n|---|---|---|---|\n' +
      results.captures
        .map(
          (c) =>
            `| [${c.file}](${c.file}) | ${c.path} | ${c.viewport} | ${c.theme} |`,
        )
        .join('\n') +
      '\n',
  );
}
console.log(
  `${results.captures.length} catture; ${results.checks.length} verifiche; nessun errore JavaScript`,
);
