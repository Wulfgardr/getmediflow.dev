import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { resolve, extname } from 'node:path';

const root = resolve(
  process.argv.find((arg) => arg.startsWith('--root='))?.slice(7) ??
    'dist/client',
);
const port = Number(
  process.argv.find((arg) => arg.startsWith('--port='))?.slice(7) ?? 8776,
);
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.rsc': 'text/x-component',
};
createServer((request, response) => {
  try {
    const pathname = decodeURIComponent(
      new URL(request.url, 'http://localhost').pathname,
    );
    const path = resolve(root, '.' + pathname);
    if (path !== root && !path.startsWith(root + '/'))
      throw new Error('Outside root');
    const candidates =
      pathname === '/'
        ? [resolve(root, 'index.html')]
        : [path + '.html', resolve(path, 'index.html'), path];
    const file = candidates.find((candidate) => {
      try {
        return statSync(candidate).isFile();
      } catch {
        return false;
      }
    });
    const notFound = !file || /^\/(?:en\/)?404(?:\.html|\/)?$/.test(pathname);
    const englishFallback =
      /^\/en(?:\/|$)/.test(pathname) &&
      existsSync(resolve(root, 'en/404.html'));
    const servedFile =
      file ?? resolve(root, englishFallback ? 'en/404.html' : '404.html');
    response.writeHead(notFound ? 404 : 200, {
      'Content-Type': types[extname(servedFile)] ?? 'application/octet-stream',
      'Cache-Control': 'no-store',
    });
    response.end(readFileSync(servedFile));
  } catch {
    response.writeHead(400);
    response.end('Invalid path');
  }
}).listen(port, '127.0.0.1', () =>
  console.log(`Static dist/client: http://127.0.0.1:${port}`),
);
