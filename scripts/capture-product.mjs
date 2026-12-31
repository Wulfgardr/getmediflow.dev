import { casoSito } from './caso-sito.mjs';
import { spawn, execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'node:net';

const argument = (name) =>
  process.argv
    .find((value) => value.startsWith(`--${name}=`))
    ?.slice(name.length + 3);
const checkout = argument('checkout') && resolve(argument('checkout'));
const output = argument('out') && resolve(argument('out'));
const prebuilt = argument('prebuilt') && resolve(argument('prebuilt'));
const prebuiltId = argument('build-id');
if (!checkout || !output || (prebuilt && !prebuiltId))
  throw new Error(
    'Uso: node scripts/capture-product.mjs --checkout=<clone pulito di MediFlow con node_modules> --out=<cartella nuova> [--prebuilt=<checkout con .next già costruita> --build-id=<BUILD_ID atteso>]',
  );
const git = (...args) =>
  execFileSync('git', ['-C', checkout, ...args], { encoding: 'utf8' }).trim();
if (git('status', '--porcelain', '--untracked-files=no'))
  throw new Error(
    `${checkout} ha modifiche: le catture devono venire da un albero pulito`,
  );
const revision = git('rev-parse', 'HEAD');
if (existsSync(output)) throw new Error(`${output} esiste già`);
mkdirSync(output, { recursive: true });

const here = join(dirname(fileURLToPath(import.meta.url)), 'product-capture');
const placed = [
  'site-capture.spec.ts',
  'site-capture.config.ts',
  'site-patient.ts',
].map((name) => join(checkout, 'visual-qualification', name));
placed.push(join(checkout, 'e2e', 'fixtures', 'esempio-sito.ts'));
if (placed.some((file) => existsSync(file)))
  throw new Error('La checkout contiene già le prove del sito.');
const distDir = prebuilt ? '.next' : '.next-e2e';
if (existsSync(join(checkout, distDir)))
  throw new Error(
    `${join(checkout, distDir)} esiste già: serve un clone pulito`,
  );
const work = mkdtempSync(join(tmpdir(), 'mediflow-site-capture-'));
const buildData = join(work, 'build-data');
const data = join(work, 'data');
const port = await new Promise((done) => {
  const probe = createServer().listen(0, '127.0.0.1', () => {
    const { port: free } = probe.address();
    probe.close(() => done(free));
  });
});
const baseURL = `http://127.0.0.1:${port}`;
const common = {
  ...process.env,
  MEDIFLOW_NEXT_DIST_DIR: distDir,
  MEDIFLOW_E2E_DISABLE_LEGACY_COPY: '1',
  E2E_DISABLE_LEGACY_COPY: '1',
  E2E_DISPLAY_NAME: 'Dott. Sintetico',
  E2E_AMBULATORY_NAME: 'Ambulatorio di prova',
};
const run = (command, args, env, cwd = checkout) =>
  new Promise((done, fail) => {
    const child = spawn(command, args, { cwd, env, stdio: 'inherit' });
    child.once('exit', (code) =>
      code === 0
        ? done()
        : fail(new Error(`${command} ${args.join(' ')}: ${code}`)),
    );
  });

let server;
try {
  if (prebuilt) {
    const source = JSON.parse(
      readFileSync(
        join(prebuilt, distDir, 'standalone', 'mediflow-build-identity.json'),
        'utf8',
      ),
    );
    if (
      source.revision !== revision ||
      source.worktreeHash !== 'clean' ||
      source.buildId !== prebuiltId ||
      readFileSync(join(prebuilt, distDir, 'BUILD_ID'), 'utf8').trim() !==
        prebuiltId
    )
      throw new Error(
        `Pacchetto ${prebuilt}: ${source.revision} ${source.worktreeHash} ${source.buildId}, attesi ${revision} clean ${prebuiltId}`,
      );
    execFileSync('cp', [
      '-Rc',
      join(prebuilt, distDir),
      join(checkout, distDir),
    ]);
  } else {
    mkdirSync(buildData);
    await run('npm', ['run', 'build'], {
      ...common,
      MEDIFLOW_DATA_DIR: buildData,
      MEDIFLOW_E2E_DATA_DIR: buildData,
    });
  }
  for (const [index, name] of [
    'site-capture.spec.ts',
    'site-capture.config.ts',
  ].entries())
    copyFileSync(join(here, name), placed[index]);
  const conceptSample = join(checkout, 'e2e', 'fixtures', 'concept-patient.ts');
  if (existsSync(conceptSample))
    writeFileSync(placed[3], casoSito(readFileSync(conceptSample, 'utf8')), {
      flag: 'wx',
    });
  writeFileSync(
    placed[2],
    existsSync(conceptSample)
      ? "export { createConceptPatient as createSitePatient } from '../e2e/fixtures/esempio-sito';\nexport { unlockSyntheticSheet } from '../e2e/fixtures/synthetic-sheet';\n"
      : 'export const createSitePatient = undefined, unlockSyntheticSheet = undefined;\n',
    { flag: 'wx' },
  );
  const identity = JSON.parse(
    readFileSync(
      join(checkout, distDir, 'standalone', 'mediflow-build-identity.json'),
      'utf8',
    ),
  );
  if (identity.revision !== revision || identity.worktreeHash !== 'clean')
    throw new Error(`Build ${identity.revision} diversa da HEAD ${revision}`);
  mkdirSync(data);
  writeFileSync(
    join(data, 'SYNTHETIC_ONLY'),
    'Catture sintetiche per getmediflow.dev\n',
  );
  const env = {
    ...common,
    MEDIFLOW_DATA_DIR: data,
    MEDIFLOW_E2E_DATA_DIR: data,
  };
  await run(process.execPath, ['scripts/prepare-e2e-db.mjs'], env);
  server = spawn(process.execPath, ['scripts/source-runtime.mjs', 'web'], {
    cwd: checkout,
    env: {
      ...env,
      NODE_ENV: 'production',
      HOSTNAME: '127.0.0.1',
      PORT: String(port),
    },
    stdio: ['ignore', 'ignore', 'inherit'],
  });
  let ready = false;
  for (let second = 0; second < 180 && !ready; second++) {
    ready = await fetch(`${baseURL}/api/auth/check`).then(
      (response) => response.ok,
      () => false,
    );
    if (!ready) await new Promise((wait) => setTimeout(wait, 1000));
  }
  if (!ready) throw new Error('Il server di produzione non è pronto');
  const servedIdentity = await (
    await fetch(`${baseURL}/api/system/revision`)
  ).json();
  if (
    ![revision, revision.slice(0, 12)].includes(servedIdentity.revision) ||
    !identity.sourceFingerprint ||
    servedIdentity.sourceFingerprint !== identity.sourceFingerprint
  )
    throw new Error(
      'La revisione o l’impronta dichiarata dal server differisce dalla build.',
    );
  await run(
    process.execPath,
    [
      'node_modules/@playwright/test/cli.js',
      'test',
      '--config',
      'visual-qualification/site-capture.config.ts',
    ],
    {
      ...env,
      E2E_BASE_URL: baseURL,
      E2E_PIN: '1234',
      E2E_BROWSER_CHANNEL: 'chrome',
      MF085_SYNTHETIC_E2E: '1',
      SITE_CAPTURE_OUTPUT: output,
    },
  );
  const served = readFileSync(join(output, 'revision.txt'), 'utf8').trim();
  if (!revision.startsWith(served))
    throw new Error(`Il server dichiara ${served}, HEAD è ${revision}`);
  const assets = [];
  for (const project of readdirSync(output, { withFileTypes: true }).filter(
    (entry) => entry.isDirectory() && /^(giorno|grafite)-\d+$/.test(entry.name),
  )) {
    const [theme, width] = project.name.split('-');
    for (const file of readdirSync(join(output, project.name)).filter((name) =>
      name.endsWith('.png'),
    )) {
      const meta = JSON.parse(
        readFileSync(
          join(output, project.name, file.replace('.png', '.json')),
          'utf8',
        ),
      );
      assets.push({
        file: `${project.name}/${file}`,
        theme,
        viewport: {
          width: Number(width),
          height: Number(width) === 1440 ? 900 : 844,
        },
        deviceScaleFactor: 2,
        route: meta.route,
        captureMode: 'production-runtime',
        sourceCommit: revision,
        capturedAt: meta.capturedAt,
        sha256: createHash('sha256')
          .update(readFileSync(join(output, project.name, file)))
          .digest('hex'),
      });
    }
  }
  writeFileSync(
    join(output, 'provenance.json'),
    JSON.stringify(
      {
        schemaVersion: 1,
        synthetic: true,
        sourceCommit: revision,
        browser: 'Google Chrome (channel chrome), rete limitata al loopback',
        sourceFingerprint: identity.sourceFingerprint,
        buildId: identity.buildId,
        pixelEdits: false,
        assets,
      },
      null,
      2,
    ) + '\n',
  );
  console.log(`${assets.length} catture di ${revision} in ${output}`);
} finally {
  server?.kill('SIGTERM');
  for (const file of placed) rmSync(file, { force: true });
  rmSync(join(checkout, distDir), { recursive: true, force: true });
  rmSync(work, { recursive: true, force: true });
}
