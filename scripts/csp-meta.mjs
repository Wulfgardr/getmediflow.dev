import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const charset = '<meta charSet="utf-8"/>';
const marker = 'http-equiv="Content-Security-Policy"';

export const inlineScripts = (html) =>
  [...html.matchAll(/<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g)].map(
    (match) => match[1],
  );

export function policyFor(html) {
  const hashes = [...new Set(inlineScripts(html))].map(
    (body) => `'sha256-${createHash('sha256').update(body).digest('base64')}'`,
  );
  return [
    "default-src 'self'",
    `script-src 'self' ${hashes.join(' ')}`.trim(),
    "style-src 'self'",
    "img-src 'self'",
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'none'",
    'upgrade-insecure-requests',
  ].join('; ');
}

export const metaFor = (html) =>
  `<meta ${marker} content="${policyFor(html)}"/>`;

export function withPolicy(html) {
  const clean = html.replace(
    new RegExp(`<meta ${marker} content="[^"]*"/>`),
    '',
  );
  if (!clean.includes(charset))
    throw new Error('Manca <meta charSet="utf-8"/> in testa al documento');
  return clean.replace(charset, charset + metaFor(clean));
}

export function policyIn(html) {
  return html.match(new RegExp(`<meta ${marker} content="([^"]*)"/>`))?.[1];
}

const walk = (directory) =>
  readdirSync(directory).flatMap((name) => {
    const path = join(directory, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });

if (import.meta.url.endsWith(process.argv[1]?.split('/').pop() ?? '')) {
  const root = resolve(process.argv[2] ?? 'dist/client');
  const pages = walk(root).filter((path) => path.endsWith('.html'));
  for (const path of pages)
    writeFileSync(path, withPolicy(readFileSync(path, 'utf8')));
  console.log(`CSP nel documento per ${pages.length} pagine HTML`);
}
