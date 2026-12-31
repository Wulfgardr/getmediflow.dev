import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export function readCodeSource(checkout, ref) {
  const git = (...args) =>
    execFileSync('git', ['-C', checkout, ...args], { encoding: 'utf8' }).trim();
  const revision = git('rev-parse', '--verify', `${ref}^{commit}`);
  const date = git('show', '-s', '--format=%cI', revision).slice(0, 10);
  const files = git('ls-tree', '-r', '--name-only', '-z', revision).split('\0');
  const groups = [
    'lib',
    'scripts',
    'docs',
    'native',
    'app',
    'components',
    'e2e',
    'packages',
    'plugins',
    'drizzle',
  ];
  const counts = Object.fromEntries(
    groups.map((name) => [
      name,
      files.filter((path) => path.startsWith(name + '/')).length,
    ]),
  );
  const experiments = files.some((path) => path.startsWith('experiments/'));
  return { revision, date, counts, experiments };
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const [checkout, ref = 'origin/main'] = process.argv.slice(2);
  if (!checkout)
    throw new Error(
      'Uso: node scripts/sync-codice.mjs <checkout-MediFlow> [ref]',
    );
  const source = readCodeSource(checkout, ref);
  writeFileSync(
    new URL('../app/riga/codice.json', import.meta.url),
    JSON.stringify(source, null, 2) + '\n',
  );
  console.log(
    `MediFlow ${source.revision} (${source.date}): ${JSON.stringify(source.counts)}`,
  );
}
