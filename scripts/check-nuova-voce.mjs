import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';

const baseUrl = (process.argv[2] || 'http://127.0.0.1:8776').replace(/\/$/, '');
const parsedBase = new URL(baseUrl);
if (!['127.0.0.1', 'localhost'].includes(parsedBase.hostname)) {
  console.error('Only loopback URLs are allowed:', baseUrl);
  process.exit(1);
}

const profile = mkdtempSync(join(tmpdir(), 'mediflow-nuova-voce-'));
const errors = [];
const blocked = [];

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function runLocale(page, route, labels) {
  await page.goto(baseUrl + route, { waitUntil: 'networkidle' });
  const root = page.locator('#voce');
  await root.waitFor({ state: 'visible' });

  assert(
    (await root.getAttribute('data-phase')) === 'vuota',
    `${route}: expected initial phase vuota`,
  );
  assert(
    (await root.locator('output').textContent()).trim() === '',
    `${route}: status output should be empty at rest`,
  );

  const field = root.locator('#nuova-voce-testo');
  await field.fill('   ');
  assert(
    (await root.getAttribute('data-phase')) === 'vuota',
    `${route}: whitespace-only must stay vuota`,
  );

  await field.fill('');
  await root.getByRole('button', { name: labels.insertSample }).click();
  assert(
    (await root.getAttribute('data-phase')) === 'bozza',
    `${route}: sample button should enter bozza`,
  );

  const sampleValue = await field.inputValue();
  const caretAfterSample = await field.evaluate((el) => [
    document.activeElement === el,
    el.selectionStart,
    el.selectionEnd,
    el.value.length,
  ]);
  assert(
    caretAfterSample[0] &&
      caretAfterSample[1] === caretAfterSample[3] &&
      caretAfterSample[2] === caretAfterSample[3],
    `${route}: sample button must focus field with caret at end synchronously`,
  );

  const rapidAfterSample = 'Richiamo sostituito subito.';
  await field.selectText();
  await page.keyboard.insertText(rapidAfterSample);
  assert(
    (await field.inputValue()) === rapidAfterSample,
    `${route}: immediate select+replace after insertSample must not append`,
  );

  const edited =
    sampleValue +
    '\nSeconda riga per controllare la crescita del campo senza spezzare la linea.';
  await field.fill(edited);

  await root.getByRole('button', { name: labels.review }).click();
  assert(
    (await root.getAttribute('data-phase')) === 'rilettura',
    `${route}: review button should enter rilettura`,
  );
  assert(
    await field.evaluate((el) => el.readOnly),
    `${route}: textarea must be readOnly in rilettura`,
  );

  await root.getByRole('button', { name: labels.editAgain }).click();
  assert(
    (await root.getAttribute('data-phase')) === 'bozza',
    `${route}: editAgain should return to bozza`,
  );
  assert(
    (await field.inputValue()) === edited,
    `${route}: text must not be lost returning from rilettura`,
  );

  const caretAfterBack = await field.evaluate((el) => [
    document.activeElement === el,
    el.selectionStart,
    el.selectionEnd,
    el.value.length,
  ]);
  assert(
    caretAfterBack[0] &&
      caretAfterBack[1] === caretAfterBack[3] &&
      caretAfterBack[2] === caretAfterBack[3],
    `${route}: editAgain must focus field with caret at end synchronously`,
  );

  const rapidAfterBack = 'Prossima telefonata venerdì alle undici.';
  await field.selectText();
  await page.keyboard.insertText(rapidAfterBack);
  assert(
    (await field.inputValue()) === rapidAfterBack,
    `${route}: immediate select+replace after editAgain must not append`,
  );

  await root.getByRole('button', { name: labels.review }).click();
  await root.getByRole('button', { name: labels.confirm }).click();
  assert(
    (await root.getAttribute('data-phase')) === 'registrata',
    `${route}: confirm should enter registrata`,
  );
  assert(
    await field.evaluate((el) => el.readOnly),
    `${route}: textarea must be readOnly in registrata`,
  );

  const details = root.locator('details');
  assert(
    !(await details.evaluate((el) => el.open)),
    `${route}: dictation question should start closed`,
  );
  await details.locator('summary').click();
  const adrHref = await details
    .locator('a[href*="0218-trascrizione-del-dettato-sul-mac.md#misure"]')
    .getAttribute('href');
  assert(
    Boolean(adrHref),
    `${route}: missing transcription test link in details`,
  );

  await root.getByRole('button', { name: labels.writeAnother }).click();
  assert(
    (await root.getAttribute('data-phase')) === 'vuota',
    `${route}: writeAnother should reset to vuota`,
  );
  assert(
    (await field.inputValue()) === '',
    `${route}: textarea must be empty after reset`,
  );

  const storageCount = await page.evaluate(
    () => window.localStorage.length + window.sessionStorage.length,
  );
  assert(storageCount === 0, `${route}: unexpected web storage usage`);

  const overflowDesktop = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
  assert(!overflowDesktop, `${route}: horizontal overflow on desktop`);
}

let context;
try {
  context = await chromium.launchPersistentContext(profile, {
    channel: 'chrome',
    headless: true,
    chromiumSandbox: true,
    viewport: { width: 1440, height: 900 },
  });
  const page = context.pages()[0] || (await context.newPage());
  await page.route('**/*', (route) => {
    const reqUrl = route.request().url();
    if (
      reqUrl.startsWith('http://127.0.0.1') ||
      reqUrl.startsWith('http://localhost') ||
      reqUrl.startsWith('data:') ||
      reqUrl.startsWith('blob:')
    ) {
      return route.continue();
    }
    blocked.push(reqUrl);
    return route.abort();
  });
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`console: ${msg.text()}`);
  });

  await runLocale(page, '/', {
    insertSample: 'Inserisci un esempio',
    review: 'Rileggi',
    editAgain: 'Modifica il testo',
    confirm: 'Registra nella pagina',
    writeAnother: 'Scrivi un’altra voce',
  });

  await runLocale(page, '/en', {
    insertSample: 'Insert a sample note',
    review: 'Review',
    editAgain: 'Edit text',
    confirm: 'Record on this page',
    writeAnother: 'Write another entry',
  });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(baseUrl + '/', { waitUntil: 'networkidle' });
  const mobileMetrics = await page.evaluate(() => {
    const root = document.getElementById('voce');
    const btn = root?.querySelector('button');
    return {
      overflow: document.documentElement.scrollWidth > window.innerWidth,
      btnHeight: btn ? Math.round(btn.getBoundingClientRect().height) : 0,
    };
  });
  assert(!mobileMetrics.overflow, 'mobile: horizontal overflow detected');
  assert(
    mobileMetrics.btnHeight >= 44,
    `mobile: button touch target too small (${mobileMetrics.btnHeight}px)`,
  );
  assert(
    blocked.length === 0,
    `blocked external requests: ${blocked.join(', ')}`,
  );
  assert(errors.length === 0, `runtime errors: ${errors.join('; ')}`);

  console.log(
    'check-nuova-voce OK:',
    JSON.stringify({ baseUrl, mobileMetrics }),
  );
} finally {
  if (context) await context.close();
  rmSync(profile, { recursive: true, force: true });
}
