import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync, readdirSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { hash, inspect, validate } from './html.mjs';
import { origin, paths, aliases, fileFor, sitemap, robots } from './pages.mjs';
import approved from './approved.json' with { type: 'json' };

assert.deepEqual(readdirSync('ops/http'), ['_redirects']);
assert.equal(
  readFileSync('ops/http/_redirects', 'utf8'),
  '/* ' + origin + '/:splat 301\n',
);
const dir = resolve(process.argv[2] || 'release');
const read = (f) => readFileSync(join(dir, f));
const text = (f) => read(f).toString();
const manifest = new Set([
  ...Object.keys(approved.assets),
  '_headers',
  '_redirects',
  'robots.txt',
  'sitemap.xml',
]);
const docs = {};
const targets = new Set();
const files = readdirSync(dir, { recursive: true, withFileTypes: true });
for (const e of files)
  assert.ok(!e.isSymbolicLink(), 'Collegamento inatteso ' + e.name);
for (const [file, digest] of Object.entries(approved.assets)) {
  assert.equal(
    hash(read(file)),
    digest,
    'Risorsa diversa dal pacchetto verificato ' + file,
  );
  assert.equal(hash(readFileSync('public/' + file)), digest, file);
}
for (const path of [...paths, '/404', '/en/404']) {
  const file = fileFor(path),
    html = text(file);
  manifest.add(file);
  manifest.add(file.replace(/\.html$/, '.rsc'));
  if (paths.includes(path))
    docs[path] = validate(html, path, approved.body[path]);
  else {
    docs[path] = inspect(html, path);
    assert.match(docs[path].robots, /noindex/);
  }
}
for (const home of ['/', '/en'])
  for (const id of aliases) assert.ok(docs[home].ids.has(id), home + '#' + id);
for (const route of ['/mappa', '/en/map'])
  assert.ok(
    docs[route].ids.has('_R_qdi_-panel'),
    route + ' collegamento storico ai documenti',
  );
for (const route of ['/come-fatto', '/en/how-its-made'])
  assert.ok(
    docs[route].ids.has('_R_3idi_-panel'),
    route + ' collegamento storico alla mappa',
  );
assert.equal(new Set(paths.map((p) => docs[p].title)).size, paths.length);
for (const [file, source] of [
  ['_headers', 'headers.txt'],
  ['_redirects', 'redirects.txt'],
])
  assert.equal(text(file), readFileSync('ops/' + source, 'utf8'), file);
assert.equal(text('robots.txt'), robots);
assert.equal(text('sitemap.xml'), sitemap());
for (const [source, info] of Object.entries(docs)) {
  for (const href of [...info.links, ...info.references]) {
    const u = new URL(href, origin + source);
    assert.ok(u.protocol === 'https:', 'Protocollo ' + u.protocol);
    if (u.origin !== origin) continue;
    const path = decodeURIComponent(u.pathname);
    targets.add(path + u.hash);
    if (Object.hasOwn(docs, path)) {
      if (u.hash)
        assert.ok(
          docs[path].ids.has(decodeURIComponent(u.hash.slice(1))),
          source + ' → ' + path + u.hash,
        );
    } else
      assert.ok(
        existsSync(join(dir, path)) && statSync(join(dir, path)).isFile(),
        source + ' → ' + path,
      );
  }
}
for (const file of readdirSync(dir, { recursive: true })) {
  if (!statSync(join(dir, file)).isFile()) continue;
  assert.ok(
    manifest.has(file) ||
      /^_next\/static\/[a-f0-9]{24}\/_(build|ssg)Manifest\.js$/.test(file) ||
      /^_next\/static\/(chunks|css|media)\/[a-zA-Z0-9._-]+\.(css|js|woff2)$/.test(
        file,
      ),
    'File estraneo ' + file,
  );
  if (/\.(html|css|json|rsc|js|xml|txt)$/.test(file)) {
    const raw = text(file);
    assert.ok(
      !/\/Users\/|\/home\/runner\/|file:\/\/\/|appgprj_|@openai\/sites|Nomett|BEGIN [A-Z ]*PRIVATE KEY|github_pat_|ghp_[\w]{28}/.test(
        raw,
      ),
      'Contenuto locale o riservato in ' + file,
    );
    if (file.endsWith('.css'))
      for (const [, u] of raw.matchAll(/url\(['"]?(\/[^'")]+)["']?\)/g))
        assert.ok(existsSync(join(dir, u)), u);
  }
}
const attachments = JSON.parse(text('scheda/provenance.json'));
assert.ok(
  attachments.synthetic &&
    attachments.pixelEdits === false &&
    attachments.displayName === 'Pisano Laura',
);
assert.equal(Object.keys(attachments.assets).length, 12);
for (const [name, a] of Object.entries(attachments.assets))
  assert.equal(hash(read('scheda/' + name + '.png')), a.sha256);
console.log(
  paths.length,
  'pagine bilingui,',
  Object.keys(approved.assets).length,
  'risorse approvate,',
  targets.size,
  'destinazioni interne, sitemap e 404 verificate',
);
