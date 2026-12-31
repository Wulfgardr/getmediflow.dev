import { parse } from 'parse5';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { policyFor, policyIn } from '../scripts/csp-meta.mjs';
import { origin, pairs } from './pages.mjs';

export const hash = (data) => createHash('sha256').update(data).digest('hex');
export const inspect = (html, route) => {
  const ids = new Set(),
    links = [],
    images = [],
    alternates = {},
    references = [],
    text = [];
  const info = { ids, links, images, alternates, references };
  function visit(v) {
    const name = v.nodeName;
    const a = Object.fromEntries((v.attrs ?? []).map((k) => [k.name, k.value]));
    if (a.id) {
      assert.ok(!ids.has(a.id), 'ID duplicato ' + route + ' #' + a.id);
      ids.add(a.id);
    }
    if (name === 'script' && a.src) references.push(a.src);
    if (name === 'link') {
      if (a.rel === 'canonical') info.canonical = a.href;
      if (a.rel === 'alternate') alternates[a.hreflang] = a.href;
      if (
        [
          'stylesheet',
          'modulepreload',
          'preload',
          'icon',
          'apple-touch-icon',
        ].includes(a.rel) &&
        a.href
      )
        references.push(a.href);
    }
    if (name === 'meta' && a.name === 'robots') info.robots = a.content;
    if (name === 'meta' && a.name === 'description')
      info.description = a.content;
    if (name === 'html') info.lang = a.lang;
    if (name === 'img') {
      assert.ok('alt' in a, 'Testo alternativo assente in ' + route);
      images.push(a.src);
      if (a.src) references.push(a.src);
    }
    if (name === 'source' && a.srcset)
      references.push(
        ...a.srcset.split(',').map((s) => s.trim().split(/\s/)[0]),
      );
    if (name === 'a' && a.href) links.push(a.href);
    if (['script', 'style', 'template'].includes(name)) return;
    if (name === '#text') text.push(v.value);
    if (name === 'title')
      info.title = v.childNodes.map((n) => n.value).join('');
    if (name === 'h1') info.headings = (info.headings ?? 0) + 1;
    for (const child of v.childNodes ?? []) visit(child);
  }
  visit(parse(html));
  info.content = hash(text.join(' ').replace(/\s+/g, ' ').trim());
  return info;
};
export function validate(html, path, expected) {
  const info = inspect(html, path),
    pair = pairs.find((p) => p.includes(path));
  assert.equal(info.lang, path.startsWith('/en') ? 'en' : 'it', path);
  assert.ok(
    info.title?.trim() && info.description?.trim(),
    path + ' titolo o descrizione',
  );
  assert.equal(info.headings, 1, path + ' titolo principale');
  assert.equal(
    info.canonical && new URL(info.canonical).href,
    origin + path,
    path + ' canonical',
  );
  for (const [i, lang] of ['it', 'en'].entries())
    assert.equal(
      info.alternates[lang] && new URL(info.alternates[lang]).href,
      origin + pair[i],
      path + ' lingua ' + lang,
    );
  assert.ok(!info.robots?.includes('noindex'), path + ' esclusa dai risultati');
  assert.equal(
    info.content,
    expected,
    path + ' contenuti diversi dalla versione approvata',
  );
  assert.ok(
    policyIn(html) && policyFor(html) === policyIn(html),
    path + ' CSP',
  );
  return info;
}
