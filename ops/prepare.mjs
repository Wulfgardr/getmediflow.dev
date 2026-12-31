import {
  cpSync,
  copyFileSync,
  existsSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { fileFor, paths, robots, sitemap } from './pages.mjs';
import { policyIn, policyFor } from '../scripts/csp-meta.mjs';
import assert from 'node:assert/strict';

const src = 'dist/client';
const tmp = 'dist/package';
for (const route of [...paths, '/en/404', '/404']) {
  const html = readFileSync(join(src, fileFor(route)), 'utf8');
  assert.equal(policyIn(html), policyFor(html), 'CSP ' + route);
}
rmSync(tmp, { recursive: true, force: true });
cpSync(src, tmp, {
  recursive: true,
  filter: (f) =>
    ![
      'dist/client/.vite',
      'dist/client/come-e-fatto.html',
      'dist/client/come-e-fatto.rsc',
      'dist/client/vinext-client-entry-manifest.json',
    ].includes(f),
});
writeFileSync(join(tmp, 'sitemap.xml'), sitemap());
writeFileSync(join(tmp, 'robots.txt'), robots);
copyFileSync('ops/headers.txt', join(tmp, '_headers'));
copyFileSync('ops/redirects.txt', join(tmp, '_redirects'));
if (existsSync('release')) {
  assert.ok(
    existsSync('release/_headers') && existsSync('release/_redirects'),
    'release non riconosciuta',
  );
  rmSync('release', { recursive: true });
}
renameSync(tmp, 'release');
