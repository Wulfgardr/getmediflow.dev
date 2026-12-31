import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const checks = [
  [
    '/',
    'MediFlow · Cartella clinica per la medicina del territorio',
    'it',
    'id="giornata"',
  ],
  [
    '/en',
    'MediFlow · Medical records for community care',
    'en',
    'id="giornata"',
  ],
  ['/progetto', 'MediFlow · Il progetto', 'it', '<blockquote'],
  ['/en/project', 'MediFlow · The project', 'en', '<blockquote'],
  ['/scheda', 'MediFlow · La scheda', 'it', 'id="visita"'],
  ['/en/record', 'MediFlow · The record', 'en', 'id="visita"'],
  ['/mappa', 'MediFlow · Mappa del codice', 'it', 'data-atlas'],
  ['/en/map', 'MediFlow · Code map', 'en', 'data-atlas'],
  ['/novita', 'MediFlow · Novità', 'it', '#percorso-visit'],
  ['/en/changes', 'MediFlow · What’s new', 'en', '#percorso-visit'],
  ['/come-fatto', 'MediFlow · Come è fatto', 'it', 'data-usage-chart'],
  ['/en/how-its-made', 'MediFlow · How it is made', 'en', 'data-usage-chart'],
  ['/prototipo', 'MediFlow · Una voce nel diario', 'it', 'id="new-entry"'],
  ['/en/simulation', 'MediFlow · A new diary entry', 'en', 'id="new-entry"'],
];
for (const [route, title, lang, expected] of checks) {
  const html = readFileSync(
    'dist/client' + (route === '/' ? '/index' : route) + '.html',
    'utf8',
  );
  assert.ok(html.includes(`<title>${title}</title>`), `${route}: title`);
  assert.ok(html.includes(`<html lang="${lang}"`), `${route}: language`);
  assert.ok(html.includes(expected), `${route}: expected page content`);
  assert.ok(
    !html.includes('0.8.6') && !html.includes('\u2014'),
    `${route}: stale typography/version`,
  );
}
console.log(
  'Titolo, lingua e contenuto di',
  checks.length,
  'pagine statiche verificati',
);
