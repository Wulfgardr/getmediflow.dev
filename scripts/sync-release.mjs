import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { buildRepoMap } from './build-repo-map.mjs';
import { sourceText, normalise } from './source-validation.mjs';
import { deriveReleaseState } from './release-state.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const [checkoutArg, ref] = process.argv.slice(2);
if (!checkoutArg || !ref)
  throw new Error(
    'Usage: node scripts/sync-release.mjs <mediflow-checkout> <tag-or-sha>',
  );
const checkout = resolve(checkoutArg);
const atlas = buildRepoMap(checkout, ref);
const usageRaw = sourceText(
  checkout,
  atlas.revision,
  'docs/data/development-usage.json',
);
const usage = JSON.parse(usageRaw);
if (
  usage.scope !== 'mediflow' ||
  usage.attribution?.unattributedUsage !== 'excluded'
)
  throw new Error('Usage must be the public MediFlow-only dataset');
for (const series of ['history', 'effort']) {
  if (!Array.isArray(usage[series]) || !usage[series].length)
    throw new Error(`Missing usage series: ${series}`);
  for (const row of usage[series])
    if (!Number.isSafeInteger(row.tokens) || row.tokens < 0)
      throw new Error('Invalid token count');
}
for (const env of usage.environments) {
  if (
    usage.history
      .filter((row) => row.environment === env.environment)
      .reduce((sum, row) => sum + row.tokens, 0) !== env.totalTokens
  )
    throw new Error(`Usage total mismatch: ${env.environment}`);
}
if (
  usage.effort.reduce((sum, row) => sum + row.tokens, 0) !==
  usage.effortSource.totalTokens
)
  throw new Error('Effort total mismatch');
const canonical = sourceText(
  checkout,
  atlas.revision,
  'docs/development-usage.md',
);
const paragraph = (heading) =>
  canonical.split(`## ${heading}\n`)[1]?.split('\n## ')[0];
const table = paragraph('Che cosa significa «assistito»')
  .split('\n')
  .filter((line) => line.startsWith('|') && !line.includes(':--'))
  .slice(1)
  .map((line) =>
    line
      .split('|')
      .slice(1, -1)
      .map((cell) => cell.trim()),
  );
if (table.length !== 6)
  throw new Error(
    'Canonical responsibility table changed; review translations',
  );
const merge = normalise(
  paragraph('Che cosa significa «assistito»')
    .split('Nessun passaggio')[1]
    ?.split('\n\n')[0] ?? '',
);
if (!merge.includes('controlli obbligatori verdi'))
  throw new Error('Canonical merge conditions changed; review disclosure');
const disclosure = {
  revision: atlas.revision,
  introduction: normalise(canonical.split('\n\n')[1]).split(
    ' Questa pagina spiega',
  )[0],
  merge: 'Nessun passaggio ' + merge,
  table,
};
const encode = (value) => JSON.stringify(value, null, 2) + '\n';
const releaseState = deriveReleaseState(checkout, atlas.revision);
const hash = (value) => createHash('sha256').update(value).digest('hex');
const atlasRaw = encode(atlas);
const release =
  releaseState.stage === 'published' ? `v${releaseState.published}` : null;
const previousRelease = release ? null : `v${releaseState.published}`;
const provenance = {
  schemaVersion: 1,
  release,
  previousRelease,
  repository: atlas.repository,
  revision: atlas.revision,
  revisionDate: atlas.revisionDate,
  tokenSnapshotDate: usage.snapshotDate,
  sources: [
    'docs/development-usage.md',
    'docs/data/development-usage.json',
    'docs/known-limitations.md',
  ].map((path) => ({
    path,
    sha256: hash(sourceText(checkout, atlas.revision, path)),
  })),
  artifacts: {
    atlasSha256: hash(atlasRaw),
    usageSha256: hash(usageRaw),
    disclosureSha256: hash(encode(disclosure)),
  },
};
mkdirSync(resolve(root, 'public/development'), { recursive: true });
mkdirSync(resolve(root, 'public/mappa'), { recursive: true });
writeFileSync(resolve(root, 'public/mappa/atlas.json'), atlasRaw);
writeFileSync(resolve(root, 'public/development/usage.json'), usageRaw);
writeFileSync(
  resolve(root, 'public/development/disclosure.json'),
  encode(disclosure),
);
writeFileSync(
  resolve(root, 'public/development/provenance.json'),
  encode(provenance),
);
const productPath = resolve(root, 'public/product/provenance.json');
const product = JSON.parse(readFileSync(productPath, 'utf8'));
product.developmentSource = {
  revision: atlas.revision,
  provenance: '/development/provenance.json',
  note: 'Development page and atlas only. Screenshot sourceCommit values remain independent.',
};
writeFileSync(productPath, encode(product));
writeFileSync(
  resolve(root, 'public/product/release.json'),
  encode(releaseState),
);
console.log(
  `Synchronized source ${atlas.revision}; token snapshot ${usage.snapshotDate}. Screenshot provenance preserved.`,
);
console.log(
  `Release: ${releaseState.stage} · published ${releaseState.published}` +
    (releaseState.upcoming ? ` · upcoming ${releaseState.upcoming}` : '') +
    ` · schema ${releaseState.schema.from} → ${releaseState.schema.to} from ${releaseState.upgradeFrom}`,
);
for (const args of [
  ['run', 'lint'],
  ['run', 'build'],
]) {
  const result = spawnSync('npm', args, { cwd: root, stdio: 'inherit' });
  if (result.status !== 0) process.exit(result.status ?? 1);
}
const result = spawnSync(
  process.execPath,
  [
    'scripts/check-site.mjs',
    `--checkout=${checkout}`,
    ...process.argv.slice(4),
  ],
  { cwd: root, stdio: 'inherit' },
);
process.exitCode = result.status ?? 1;
