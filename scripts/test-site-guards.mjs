import { dataCampione } from '../app/schedario/caso.mjs';
import { checkDuo } from './duo.mjs';
import assert from 'node:assert/strict';
import {
  cpSync,
  mkdtempSync,
  readFileSync,
  writeFileSync,
  rmSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve, join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { staleReleaseText } from './release-state.mjs';
import { structures } from './atlas-content.mjs';
import { buildRepoMap } from './build-repo-map.mjs';
import {
  checkRecordSummary,
  checkSimulation,
  checkSimulationCase,
  checkSimulationLabels,
  productInterface,
} from './representations.mjs';
import { sourceText } from './source-validation.mjs';
import {
  compareMaterials,
  materialsCss,
  productMaterials,
  recordContext,
  recordTokens,
} from './materials.mjs';
import {
  simulationCase,
  simulationCopy,
  steps,
} from '../app/simulation-copy.ts';

const checkout = process.argv.find((arg) => arg.startsWith('--checkout='));
if (!checkout)
  throw new Error(
    'Usage: node scripts/test-site-guards.mjs --checkout=<mediflow-checkout>',
  );
const releaseState = JSON.parse(
  readFileSync('public/product/release.json', 'utf8'),
);
const schema = `updates the schema from ${releaseState.schema.from} to ${releaseState.schema.to}`;
const app = `install the app ${releaseState.app.version} (build ${releaseState.app.build})`;
assert.deepEqual(
  staleReleaseText(releaseState, `${schema}. ${app}. ${schema}.`),
  [],
);
assert.equal(
  staleReleaseText(releaseState, `${schema}. ${schema}0.`).length,
  1,
);
assert.equal(
  staleReleaseText(releaseState, `install the app 0.0.0 (build 0). ${app}.`)
    .length,
  1,
);
const releaseText =
  releaseState.stage === 'published'
    ? [
        `Sto preparando la ${releaseState.published}`,
        `${releaseState.published} is tagged`,
      ]
    : releaseState.upcoming
      ? [
          `La ${releaseState.upcoming} è pubblicata`,
          `${releaseState.upcoming} is not tagged yet`,
        ]
      : [
          `Sto chiudendo la ${releaseState.superseded[0]}`,
          `${releaseState.superseded[0]} no longer ships on its own`,
        ];
const root = mkdtempSync(join(tmpdir(), 'mediflow-site-guards-'));
const run = () =>
  spawnSync(
    process.execPath,
    [
      'scripts/check-site.mjs',
      `--root=${root}`,
      checkout,
      `--report=${root}/report.json`,
    ],
    { encoding: 'utf8' },
  );
const outcomes = [];
try {
  const checkoutPath = checkout.slice(11);
  const revision = JSON.parse(
    readFileSync('public/mappa/atlas.json', 'utf8'),
  ).revision;
  assert.equal(buildRepoMap(checkoutPath, revision).revision, revision);
  structures[0].paths.push('app/GENERATOR-MUST-REJECT-THIS.ts');
  try {
    assert.throws(
      () => buildRepoMap(checkoutPath, revision),
      /Missing pinned source: app\/GENERATOR-MUST-REJECT-THIS.ts/,
    );
    outcomes.push({
      case: 'Generator rejects a nonexistent source path',
      status: 1,
      detected: true,
    });
  } finally {
    structures[0].paths.pop();
  }
  const [capture] = JSON.parse(
    readFileSync('public/visita/provenance.json', 'utf8'),
  ).assets;
  const product = productInterface((file) =>
    sourceText(checkout.slice(11), capture.sourceCommit, file),
  );
  const shownRecord = JSON.parse(
    readFileSync('public/discesa/provenance.json', 'utf8'),
  ).sourceCommit;
  const receipt = JSON.parse(
    readFileSync('public/discesa/provenance.json', 'utf8'),
  );
  const verifyDuo = (data) => checkDuo(data, checkout.slice(11), shownRecord);
  assert.deepEqual(verifyDuo(receipt), []);
  assert.match(
    verifyDuo({
      ...receipt,
      duoSourceCommit: '25cd091b6f9de094643c77f676ca190267490a14',
    })[0],
    /Duo interface changed/,
  );
  const flat = structuredClone(receipt);
  flat.assets.find((a) => a.file === 'duo-chiuso-scheda-dark.webp').sha256 =
    flat.assets.find((a) => a.file === 'duo-chiuso-scheda-light.webp').sha256;
  assert.deepEqual(verifyDuo(flat), [
    'Duo themes must be distinct: chiuso-scheda',
  ]);
  assert.match(
    verifyDuo({
      ...receipt,
      assets: receipt.assets.filter((a) => !a.file.includes('aperto-terapie')),
    })[0],
    /Wrong or missing Duo capture/,
  );
  const repeated = structuredClone(receipt);
  repeated.assets.find(
    (a) => a.file === 'duo-aperto-terapie-light.webp',
  ).sha256 = repeated.assets.find(
    (a) => a.file === 'duo-aperto-scheda-light.webp',
  ).sha256;
  assert.match(verifyDuo(repeated)[0] ?? '', /Duo views must be distinct/);
  const wrongDisplay = structuredClone(receipt);
  wrongDisplay.assets.find(
    (a) => a.file === 'duo-chiuso-scheda-light.webp',
  ).display = 3;
  assert.match(
    verifyDuo(wrongDisplay)[0] ?? '',
    /Wrong or missing Duo capture/,
  );
  outcomes.push({
    case: 'Duo source, both displays and unique record, medication and theme captures',
    detected: true,
  });
  const shownProduct = productInterface((file) =>
    sourceText(checkout.slice(11), shownRecord, file),
  );
  const simulation = { ...simulationCopy, steps };
  assert.deepEqual(checkSimulation({ product: shownProduct, simulation }), []);
  assert.deepEqual(
    checkSimulationCase({
      fixture: product.fixture,
      sample: simulationCase,
      capturedAt: dataCampione,
    }),
    [],
  );
  assert.match(
    checkSimulation({
      product: {
        ...shownProduct,
        navigation: [...shownProduct.navigation, 'Nuova area'],
      },
      simulation,
    })[0],
    /Simulation sidebar .* differs from the Web navigation/,
  );
  assert.match(
    checkSimulation({
      product: {
        ...shownProduct,
        groups: [...shownProduct.groups, ['Extra', ['Proposte']]],
      },
      simulation,
    })[0],
    /Simulation sidebar groups/,
  );
  assert.match(
    checkSimulation({
      product: {
        ...shownProduct,
        composerSteps: [
          '1 · Scrivi',
          '2 · Rivedi',
          '3 · Conferma',
          '4 · Registrata',
        ],
      },
      simulation,
    })[0],
    /Simulation steps .* differ from the entry composer/,
  );
  const alteredCase = structuredClone(simulationCase);
  alteredCase.patient.demoId = 13;
  alteredCase.therapies[1].dose = '1 cp al giorno';
  alteredCase.measures[0].value = '5,9 mmol/L';
  alteredCase.lastVisit.date = '01/01/2000';
  alteredCase.diary[0].day = '01/01';
  const caseErrors = checkSimulationCase({
    fixture: product.fixture,
    sample: alteredCase,
    capturedAt: dataCampione,
  });
  assert.equal(caseErrors.length, 5, caseErrors.join('\n'));
  assert.deepEqual(
    checkSimulationLabels({
      copy: { ...simulationCopy.it, closeEntry: 'Chiudi la scheda' },
      contains: (text) => text !== 'Chiudi la scheda',
    }),
    [
      'Simulation label «Chiudi la scheda» is not in the MediFlow Web components at the capture revision',
    ],
  );
  outcomes.push({
    case: 'Simulation tied to navigation, groups, composer steps, labels and the invented case',
    detected: true,
  });
  const materials = JSON.parse(
    readFileSync('app/simulation-materials.json', 'utf8'),
  );
  assert.equal(
    readFileSync('app/simulation-tokens.css', 'utf8'),
    materialsCss(materials),
  );
  const drifted = structuredClone(materials);
  drifted.grafite.vassoio = '#121418';
  assert.notEqual(materialsCss(drifted), materialsCss(materials));
  assert.deepEqual(compareMaterials(drifted, materials, recordTokens), [
    'grafite --vassoio: #121418 ≠ #101216',
  ]);
  const productTones = productMaterials(
    sourceText(checkout.slice(11), capture.sourceCommit, 'app/lume-tokens.css'),
  );
  assert.deepEqual(compareMaterials(materials, productTones, recordTokens), []);
  assert.equal(compareMaterials(drifted, productTones, recordTokens).length, 1);
  const workspaceCss = sourceText(
    checkout.slice(11),
    capture.sourceCommit,
    'components/runtime-twin-workspace.module.css',
  );
  assert.equal(recordContext(workspaceCss).wired, true);
  assert.equal(
    recordContext(
      workspaceCss.replaceAll(
        'background: var(--lume-record-canvas)',
        'background: transparent',
      ),
    ).wired,
    false,
  );
  assert.equal(
    recordContext(
      workspaceCss
        .replaceAll('data-unified-shell=', 'data-other=')
        .replaceAll('data-patient-record=', 'data-other='),
    ).wired,
    false,
  );
  assert.deepEqual(
    recordContext(
      workspaceCss.replace(
        '--lume-surface-focal: var(--lume-record-panel)',
        '--lume-surface-focal: #ffffff',
      ),
    ).missing,
    ['--lume-surface-focal: var(--lume-record-panel)'],
  );
  assert.equal(productTones.sources.pannello, 'record-panel');
  const historical = productMaterials(
    sourceText(
      checkout.slice(11),
      '42dbddac22d280437f59440faa5460eb39ce8250',
      'app/lume-tokens.css',
    ),
  );
  assert.equal(historical.sources.pannello, 'surface-focal');
  assert.equal(historical.grafite.pannello, '#1a1d22');
  assert.deepEqual(compareMaterials(materials, historical, recordTokens), []);
  const summaryCheck = (text, labels = simulationCopy) =>
    checkRecordSummary({
      read: (file) =>
        sourceText(checkout.slice(11), capture.sourceCommit, file),
      copy: labels,
      plainText: () => text,
      routes: ['/prototipo'],
    });
  assert.deepEqual(summaryCheck('Da sapere subito'), []);
  assert.match(
    summaryCheck('Da sapere subito · Smart Import')[0],
    /Obsolete proposal panel/,
  );
  assert.match(
    summaryCheck('Da sapere subito', {
      ...simulationCopy,
      it: { ...simulationCopy.it, essential: 'Quadro' },
    })[0],
    /summary differs/,
  );
  assert.match(summaryCheck('Altro')[0], /Missing patient summary/);
  outcomes.push({
    case: 'Patient summary and obsolete proposal panel',
    detected: true,
  });
  outcomes.push({
    case: 'Simulation materials tied to the v2 tokens and the product record tokens',
    detected: true,
  });
  cpSync(resolve('dist/client'), root, { recursive: true });
  const positive = run();
  assert.ok(
    [0, 2].includes(positive.status),
    positive.stdout + positive.stderr,
  );
  outcomes.push({ case: 'Unmodified static export', status: positive.status });
  /** @type {Array<[string, (raw: string) => string, string]>} */
  const cases = [
    [
      'index.html',
      (raw) =>
        raw.replace(
          'src="/discesa/duo-chiuso-scheda-light.webp"',
          'src="/discesa/duo-chiuso-elenco-light.webp"',
        ),
      'Missing interface image on /: duo-chiuso-scheda-light.webp',
    ],
    [
      'prototipo.html',
      (raw) => raw.replace('</main>', '<p>Apri il Quadro</p></main>'),
      'Obsolete proposal panel on /prototipo',
    ],

    [
      'mappa/atlas.json',
      (raw) => {
        const data = JSON.parse(raw);
        data.structures[0].sources[0].path = 'app/THIS-PATH-MUST-NOT-EXIST.ts';
        return JSON.stringify(data);
      },
      'Missing pinned source: app/THIS-PATH-MUST-NOT-EXIST.ts',
    ],
    [
      'mappa/atlas.json',
      (raw) => {
        const data = JSON.parse(raw);
        data.structures[1].conditions = data.structures[0].conditions;
        return JSON.stringify(data);
      },
      'Duplicate condition:',
    ],
    [
      'mappa/atlas.json',
      (raw) => {
        const data = JSON.parse(raw);
        data.structures[0].conditions[0].source.path =
          'docs/MISSING-CONDITION.md';
        return JSON.stringify(data);
      },
      'Missing pinned source: docs/MISSING-CONDITION.md',
    ],
    [
      'mappa/atlas.json',
      (raw) => {
        const data = JSON.parse(raw);
        data.structures[0].conditions[0].quote = '';
        return JSON.stringify(data);
      },
      'Empty condition quote:',
    ],
    [
      'mappa.html',
      (raw) =>
        raw.replace(
          /(data-structure="routes"[\s\S]*?<h3>)[^<]+/,
          '$1Pagine ed API',
        ),
      'Structure name mismatch: /mappa: routes',
    ],
    [
      'en/map.html',
      (raw) =>
        raw.replace(
          /(data-structure="documents"[\s\S]*?<h3>)[^<]+/,
          '$1Another name',
        ),
      'Structure name mismatch: /en/map: documents',
    ],
    [
      'product/release.json',
      (raw) => {
        const data = JSON.parse(raw);
        data.schema.to += 1;
        return JSON.stringify(data);
      },
      'Release state differs from MediFlow',
    ],
    [
      'novita.html',
      (raw) =>
        raw.replace('</main>', '<p>aggiorna lo schema da 0 a 0</p></main>'),
      'Release text: /novita: Text differs from lib/sqlite-schema-open.ts',
    ],
    [
      'novita.html',
      (raw) =>
        raw.replace('</main>', '<p>installa l’app 0.0.0 (build 0)</p></main>'),
      `Release text: /novita: Text differs from ${releaseState.app.source}`,
    ],
    [
      'index.html',
      (raw) => raw.replace('</main>', `<p>${releaseText[0]}.</p></main>`),
      `Release text: /: ${releaseText[1]}`,
    ],
    [
      'mappa/atlas.json',
      (raw) => {
        const data = JSON.parse(raw);
        data.descriptions.approvedOn = '2026-11-06';
        return JSON.stringify(data);
      },
      'Atlas descriptions differ from scripts/atlas-content.mjs',
    ],
    [
      'index.html',
      (raw) =>
        raw.replace(
          '</main>',
          '<img src="/product/scheda-light.png" alt=""></main>',
        ),
      'Unlisted interface representation /product/scheda-light.png on /',
    ],
    [
      'scheda/provenance.json',
      (raw) => {
        const record = JSON.parse(raw);
        record.assets['telefonata-390'].sha256 = '0'.repeat(64);
        return JSON.stringify(record);
      },
      'Record screenshot integrity failure: telefonata-390',
    ],
    [
      'scheda/provenance.json',
      (raw) => {
        const record = JSON.parse(raw);
        record.fixtureHash = '0'.repeat(64);
        return JSON.stringify(record);
      },
      'The example record does not match the synthetic case used in the simulation',
    ],
    [
      'visita/provenance.json',
      (raw) =>
        raw.replace(
          /"sha256": "[0-9a-f]{64}"/,
          `"sha256": "${'0'.repeat(64)}"`,
        ),
      'Capture hash differs from visita/provenance.json',
    ],
    [
      'index.html',
      (raw) =>
        raw.replace(
          '</main>',
          '<p>La dettatura nel client Mac usa Whisper.</p></main>',
        ),
      'Dictation uses a local service from the browser',
    ],
    [
      'index.html',
      (raw) =>
        raw.replace(
          '</main>',
          '<p>Ogni voce tiene lo storico delle modifiche.</p></main>',
        ),
      'Correction history (WUL-912) is not verified',
    ],
    [
      'en.html',
      (raw) =>
        raw.replace(/<img\b[^>]*>/g, (image) =>
          image.includes('src="/discesa/scheda-light.webp"')
            ? image.replace(/alt="[^"]*"/, 'alt="The MediFlow record."')
            : image,
        ),
      'Alt of /discesa/scheda-light.webp on /en differs from its view',
    ],
    [
      'en/changes.html',
      (raw) =>
        raw.replace('</body>', '<script>globalThis.extra = 1;</script></body>'),
      'Content-Security-Policy hashes differ from the inline scripts: /en/changes',
    ],
    [
      'novita.html',
      (raw) =>
        raw.replace(
          /<meta http-equiv="Content-Security-Policy" content="[^"]*"\/>/,
          '',
        ),
      'Content-Security-Policy must follow the charset at the top of <head>: /novita',
    ],
    [
      'prototipo.html',
      (raw) => raw.replaceAll('Il caso è inventato.', ''),
      'Simulation /prototipo must say it is invented',
    ],
    [
      'en/404.html',
      (raw) =>
        raw.replace('</main>', '<p>Leonardo directs this project.</p></main>'),
      'Third-person author mention: /en/404',
    ],
    [
      'come-fatto.html',
      (raw) =>
        raw.replace(
          /(<div\b[^>]*data-development-declaration[^>]*>)[\s\S]*?<\/div>/,
          '$1<p>Declaration removed by negative test.</p></div>',
        ),
      'Missing development declaration: /come-fatto',
    ],
    [
      'en/how-its-made.html',
      (raw) =>
        raw.replace(/<svg\b[^>]*data-usage-chart[^>]*>[\s\S]*?<\/svg>/, ''),
      'Missing usage chart: /en/how-its-made',
    ],
  ];
  for (const [path, mutate, expected] of cases) {
    const file = join(root, path);
    const original = readFileSync(file, 'utf8');
    const mutation = mutate(original);
    assert.notEqual(
      mutation,
      original,
      `${path}: fixture did not inject ${expected}`,
    );
    writeFileSync(file, mutation);
    const result = run();
    assert.equal(
      result.status,
      1,
      `${path}: mutation escaped checker: ${expected}`,
    );
    assert.ok(
      result.stdout.includes(expected),
      `${path}: failed for wrong reason: ${result.stdout}`,
    );
    outcomes.push({ case: expected, status: result.status, detected: true });
    writeFileSync(file, original);
  }
  const creditsFile = join(root, 'en/404.html');
  const originalCredits = readFileSync(creditsFile, 'utf8');
  writeFileSync(
    creditsFile,
    originalCredits
      .replace(
        '</head>',
        '<meta name="author" content="Leonardo Pegollo"></head>',
      )
      .replace(
        '</footer>',
        '<address>Leonardo Pegollo</address><small>© 2026 Leonardo Pegollo</small></footer>',
      ),
  );
  const credits = run();
  assert.ok([0, 2].includes(credits.status), credits.stdout + credits.stderr);
  outcomes.push({
    case: 'Signature, copyright and metadata accepted',
    status: credits.status,
  });
  writeFileSync(creditsFile, originalCredits);
  const restored = run();
  assert.ok(
    [0, 2].includes(restored.status),
    'Restored positive control failed',
  );
  outcomes.push({ case: 'Restored positive control', status: restored.status });
  console.log(JSON.stringify(outcomes, null, 2));
} finally {
  rmSync(root, { recursive: true, force: true });
}
