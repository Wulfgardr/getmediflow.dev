import { spawnSync } from 'node:child_process';
import {
  cpSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
  symlinkSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';

const temp = mkdtempSync(join(tmpdir(), 'getmediflow-check-'));
const source = join(temp, 'release');
const path = (f) => join(source, f);
const check = (message) => {
  const out = spawnSync(process.execPath, ['ops/check.mjs', source], {
    encoding: 'utf8',
  });
  if (message) {
    assert.equal(out.status, 1, String(message));
    assert.match(out.stderr, message);
    console.log('Rilevato', message.source);
  } else assert.equal(out.status, 0, out.stderr.slice(0, 500));
};
function alter(file, before, after, reason) {
  const original = readFileSync(path(file), 'utf8');
  try {
    assert.ok(original.includes(before), before);
    writeFileSync(path(file), original.replace(before, after));
    check(reason);
  } finally {
    writeFileSync(path(file), original);
  }
}
try {
  cpSync('release', source, { recursive: true });
  check();
  alter('index.html', 'id="territorio"', 'id="territorio-2"', /#territorio/);
  alter('en.html', 'hrefLang="it"', 'hrefLang="xx"', /\/en.*it/);
  alter('_headers', 'nosniff', 'removed', /_headers/);
  alter('index.html', '15 dicembre', '16 dicembre', /contenuti diversi/);
  alter('scheda/provenance.json', 'Pisano Laura', 'Test', /Risorsa diversa/);
  writeFileSync(path('fuori-elenco.txt'), '');
  check(/File estraneo fuori-elenco/);
  rmSync(path('fuori-elenco.txt'));
  symlinkSync('robots.txt', path('copia.txt'));
  check(/Collegamento inatteso/);
  rmSync(path('copia.txt'));
  check();
} finally {
  rmSync(temp, { recursive: true, force: true });
}
