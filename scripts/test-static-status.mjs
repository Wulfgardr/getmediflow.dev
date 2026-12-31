import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';

const server = spawn(
  process.execPath,
  ['scripts/serve-static.mjs', '--port=8876', ...process.argv.slice(2)],
  { stdio: ['ignore', 'pipe', 'inherit'] },
);
try {
  await once(server.stdout, 'data');
  for (const [path, expected] of [
    ['/', 200],
    ['/404', 404],
    ['/404.html', 404],
    ['/404/', 404],
    ['/en/404', 404],
    ['/en/404.html', 404],
    ['/en/missing-route', 404],
    ['/missing-route', 404],
    ['/banco-design', 404],
  ]) {
    const response = await fetch(`http://127.0.0.1:8876${path}`);
    assert.equal(response.status, expected, path);
    assert.match(response.headers.get('content-type'), /text\/html/, path);
    assert.match(
      await response.text(),
      path.startsWith('/en/') ? /<html lang="en"/ : /<html lang="it"/,
      path,
    );
  }
  console.log('Static status: nine routes passed');
} finally {
  server.kill();
  await once(server, 'exit');
}
