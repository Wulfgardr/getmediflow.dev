import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import approved from './approved.json' with { type: 'json' };
import { origin, paths, aliases, fileFor, sitemap } from './pages.mjs';
import { hash, validate, inspect } from './html.mjs';

const base = new URL(process.argv[2]).origin;
const local = 'http://127.0.0.1:8789';
const redirectOnly =
  base === 'http://127.0.0.1:8791' ||
  /^https:\/\/(?:[a-z0-9-]+-)?getmediflow-http\.leopg\.workers\.dev$/.test(
    base,
  );
const preview =
  /^https:\/\/(?:[a-z0-9-]+-)?getmediflow-dev\.leopg\.workers\.dev$/.test(base);
assert.ok(
  [origin, local].includes(base) || preview || redirectOnly,
  'Verifica limitata al dominio previsto',
);
const exact = process.argv.includes('--exact');
const refs = new Set();
const headers = new Set();
let count = 0;
async function get(p, from = base) {
  const url = new URL(p, from);
  assert.equal(url.origin, from);
  let r, buf;
  for (let i = 0; i < 3; i++) {
    try {
      r = await fetch(url, {
        redirect: 'manual',
        signal: AbortSignal.timeout(20000),
        headers: { 'cache-control': 'no-cache' },
      });
      buf = Buffer.from(await r.arrayBuffer());
      if (r.status < 500) break;
    } catch (e) {
      if (i === 2) throw new Error(p + ' ' + (e.cause?.code ?? e.name));
    }
  }
  count++;
  const h = r.headers;
  if (h.has('cf-ray')) headers.add(h.get('cf-ray').split('-').at(-1));
  return { h, status: r.status, buf };
}
async function batch(items, check) {
  const list = Array.from(items);
  for (let i = 0; i < list.length; i += 5)
    await Promise.all(list.slice(i, i + 5).map(check));
}
function same(v, file) {
  if (exact)
    assert.equal(
      hash(v.buf),
      hash(readFileSync('release/' + file)),
      'Byte diversi ' + file,
    );
}
if (base === origin || redirectOnly) {
  const http = redirectOnly ? base : 'http://getmediflow.dev';
  const links = [
    '/',
    '/en',
    '/en/',
    '/en/project/?a=1&b=2',
    '/mappa?prova=1',
    '/scheda/telefonata-390.png',
    '/come-e-fatto?lang=it',
    '/en/404',
    '/sitemap.xml',
    '/a%20b?c=a%20b',
    '/robots.txt',
    '/en/record',
  ];
  await batch(links, async (path) => {
    const v = await get(path, http);
    assert.equal(v.status, 301, http + path);
    assert.equal(v.h.get('location'), origin + path, path);
  });
  console.log(
    links.length,
    'reindirizzamenti 301 verso HTTPS con percorsi e parametri invariati',
  );
  if (redirectOnly) process.exit(0);
}
await batch(paths, async (path) => {
  const r = await get(path);
  assert.equal(r.status, 200, path);
  assert.match(r.h.get('content-type'), /^text\/html/);
  assert.equal(r.h.get('x-content-type-options'), 'nosniff', path);
  assert.match(
    r.h.get('content-security-policy') ?? '',
    /frame-ancestors 'none'/,
  );
  assert.match(r.h.get('strict-transport-security') ?? '', /max-age=\d+/);
  assert.equal(
    (r.h.get('x-robots-tag') || '')
      .split(',')
      .filter((token) => token.trim() === 'noindex').length,
    preview ? 1 : 0,
    'Indicizzazione ' + path,
  );
  const data = validate(r.buf.toString(), path, approved.body[path]);
  if (path === '/' || path === '/en')
    for (const id of aliases) assert.ok(data.ids.has(id), id);
  for (const ref of data.references) {
    const u = new URL(ref, base + path);
    assert.equal(u.origin, base);
    refs.add(u.pathname);
  }
  same(r, fileFor(path));
});
for (const p of [
  '/404',
  '/en/404',
  '/pagina-assente-2304',
  '/en/absent-page-2304',
  '/.vite/manifest.json',
  '/.openai/hosting.json',
  '/banco-design',
  '/ops/approved.json',
]) {
  const v = await get(p);
  assert.equal(v.status, 404, p);
  const page = inspect(v.buf.toString(), p);
  assert.equal(page.lang, p.startsWith('/en/') ? 'en' : 'it', p);
  assert.match(page.robots, /noindex/);
}
for (const [p, d] of [
  ['/index.html', '/'],
  ['/come-e-fatto', '/come-fatto'],
  ['/come-e-fatto.html', '/come-fatto'],
  ['/come-e-fatto/', '/come-fatto'],
  ...paths
    .filter((x) => x !== '/')
    .flatMap((k) => [
      [k + '/', k],
      [k + '.html', k],
    ]),
]) {
  const v = await get(p + '?prova=1');
  const allowed = [
    '/index.html',
    '/en/',
    '/en/simulation/',
    '/prototipo/',
  ].includes(p)
    ? [308]
    : p.startsWith('/come-e-fatto')
      ? [301]
      : [301, 307, 308];
  assert.ok(
    allowed.includes(v.status),
    'Reindirizzamento ' + p + ' ' + v.status,
  );
  assert.equal(
    new URL(v.h.get('location'), base).href,
    base + d + '?prova=1',
    p,
  );
}
const siteMap = await get('/sitemap.xml'),
  robot = await get('/robots.txt');
assert.equal(siteMap.status, 200);
assert.equal(siteMap.buf.toString().trim(), sitemap().trim());
assert.equal(robot.status, 200);
assert.match(
  robot.buf.toString(),
  /Sitemap:\s*https:\/\/getmediflow\.dev\/sitemap\.xml/i,
);
assert.doesNotMatch(robot.buf.toString(), /^Disallow:\s*\/\s*$/im);
for (const f of Object.keys(approved.assets)) refs.add('/' + f);
if (exact)
  for (const file of readdirSync('release', { recursive: true })) {
    if (
      statSync('release/' + file).isFile() &&
      (file.startsWith('_next/') || file.endsWith('.rsc'))
    )
      refs.add('/' + file);
  }
await batch(refs, async (p) => {
  const v = await get(p);
  assert.equal(v.status, 200, p);
  assert.ok(v.buf.length > 0, p);
  const file = p.slice(1);
  if (approved.assets[file])
    assert.equal(hash(v.buf), approved.assets[file], p);
  if (p.endsWith('.js')) assert.match(v.h.get('content-type'), /javascript/);
  if (p.endsWith('.css')) assert.match(v.h.get('content-type'), /text\/css/);
  if (p.endsWith('.webp')) assert.match(v.h.get('content-type'), /image\/webp/);
  if (p.endsWith('.png')) assert.match(v.h.get('content-type'), /image\/png/);
  same(v, file);
});
console.log(
  JSON.stringify({
    url: base,
    checkedAt: new Date().toISOString(),
    pages: paths.length,
    resources: refs.size,
    requests: count,
    exact,
    noindex: preview,
    cloudflare: [...headers].sort((a, b) => a.localeCompare(b)),
  }),
);
