import { createHash } from 'node:crypto';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const argument = (name) =>
  process.argv
    .find((value) => value.startsWith(`--${name}=`))
    ?.slice(name.length + 3);
const from = argument('from') && resolve(argument('from'));
const expected = argument('revision');
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const recipe = JSON.parse(
  readFileSync(join(root, 'scripts/product-capture/hero.json'), 'utf8'),
);
const themes = Object.keys(recipe.themes);
const digests = Object.fromEntries(
  themes.map((theme) => [theme, argument(theme)]),
);
if (!from || !expected || themes.some((theme) => !digests[theme]))
  throw new Error(
    `Uso: node scripts/install-capture.mjs --from=<cartella di capture-product.mjs> --revision=<SHA completo> ${themes.map((theme) => `--${theme}=<digest>`).join(' ')}`,
  );
const sha = (buffer) => createHash('sha256').update(buffer).digest('hex');
const receipt = JSON.parse(readFileSync(join(from, 'provenance.json'), 'utf8'));
const general = [
  [receipt.synthetic === true, 'la ricevuta non dichiara dati sintetici'],
  [receipt.pixelEdits === false, 'la ricevuta non esclude ritocchi'],
  [
    receipt.sourceCommit === expected,
    `revisione ${receipt.sourceCommit} diversa da ${expected}`,
  ],
  [
    typeof receipt.sourceFingerprint === 'string' &&
      receipt.sourceFingerprint.endsWith(':clean') &&
      receipt.sourceFingerprint.includes(expected.slice(0, 12)),
    `impronta della build ${receipt.sourceFingerprint}`,
  ],
];
const captures = themes.map((theme) => {
  const file = recipe.themes[theme].capture;
  const asset = receipt.assets.find((item) => item.file === file);
  if (!asset) throw new Error(`${file} non è nella ricevuta di ${from}`);
  const source = readFileSync(join(from, file));
  for (const [ok, message] of [
    ...general,
    [asset.theme === theme, `${file} ha tema ${asset.theme}`],
    [asset.sourceCommit === expected, `${file} è di ${asset.sourceCommit}`],
    [
      asset.captureMode === 'production-runtime',
      `${file}: modalità ${asset.captureMode}`,
    ],
    [
      asset.sha256 === digests[theme],
      `${file}: digest in ricevuta ${asset.sha256} diverso da ${digests[theme]}`,
    ],
    [
      sha(source) === digests[theme],
      `${file}: digest del file ${sha(source)} diverso da ${digests[theme]}`,
    ],
  ])
    if (!ok) throw new Error(`Cattura rifiutata: ${message}`);
  return { theme, file, asset, source };
});

const home = join(root, 'public/discesa');
const homeReceipt = JSON.parse(
  readFileSync(join(home, 'provenance.json'), 'utf8'),
);
const charts = [];
const seen = [];
for (const viewport of [1440, 390]) {
  const mobile = viewport === 390;
  const width = mobile ? 780 : 2000;
  const height = mobile ? 1688 : 1250;
  for (const theme of ['giorno', 'grafite']) {
    const file = theme + '-' + viewport + '/scheda.png';
    const picture = receipt.assets.find((entry) => entry.file === file);
    const bytes = readFileSync(join(from, file));
    if (
      !picture ||
      picture.sourceCommit !== expected ||
      picture.theme !== theme ||
      picture.captureMode !== 'production-runtime' ||
      picture.sha256 !== sha(bytes) ||
      picture.route !== '/patients/<sintetico>/modules' ||
      seen.includes(picture.sha256)
    )
      throw new Error('Cattura della scheda non verificata: ' + file);
    seen.push(picture.sha256);
    const output =
      (mobile ? 'scheda-mobile-' : 'scheda-') +
      (theme === 'giorno' ? 'light' : 'dark') +
      '.webp';
    const { data, info } = await sharp(bytes)
      .resize({ width })
      .webp({ quality: 94 })
      .toBuffer({ resolveWithObject: true });
    if (info.width !== width || info.height !== height)
      throw new Error('Dimensione scheda errata: ' + file);
    charts.push({
      output,
      data,
      date: picture.capturedAt.slice(0, 10),
      asset: {
        file: output,
        sourceSha256: picture.sha256,
        sha256: sha(data),
        surface: 'Web',
        seed: 'scripts/product-capture/site-capture.spec.ts',
        view: mobile ? 'patient-record-mobile' : 'patient-record',
        width,
        height,
        capturedAt: picture.capturedAt,
      },
    });
  }
}
homeReceipt.assets = [
  ...homeReceipt.assets.filter((a) => a.surface !== 'Web'),
  ...charts.map((c) => c.asset),
].sort((a, b) => a.file.localeCompare(b.file));
homeReceipt.duoCapturedOn ??= homeReceipt.capturedOn;
homeReceipt.capturedOn = charts[0].date;
homeReceipt.sourceCommit = expected;
const previous = JSON.parse(
  readFileSync(join(root, 'public/visita/provenance.json'), 'utf8'),
);
const installed = new Set();
const assets = [];
const derivatives = [];
for (const { theme, asset, source } of captures) {
  const target = recipe.themes[theme].target;
  const detail = { ...recipe.detail, file: recipe.themes[theme].detail };
  const { width, height } = await sharp(source).metadata();
  writeFileSync(join(root, 'public', target), source);
  installed.add(`../${target}`);
  const [x, y] = detail.backgroundSample;
  const { data } = await sharp(source)
    .extract({ left: x, top: y, width: 1, height: 1 })
    .raw()
    .toBuffer({ resolveWithObject: true });
  const layers = await Promise.all(
    detail.crops.map(
      async ({ sourceBounds: [x0, y0, x1, y1], destination: [left, top] }) => ({
        input: await sharp(source)
          .extract({ left: x0, top: y0, width: x1 - x0, height: y1 - y0 })
          .png()
          .toBuffer(),
        left,
        top,
      }),
    ),
  );
  const detailBuffer = await sharp({
    create: {
      width: detail.width,
      height: detail.height,
      channels: 3,
      background: { r: data[0], g: data[1], b: data[2] },
    },
  })
    .composite(layers)
    .png({ compressionLevel: 9 })
    .toBuffer();
  writeFileSync(join(root, 'public/visita', detail.file), detailBuffer);
  installed.add(detail.file);
  assets.push({
    file: `../${target}`,
    width,
    height,
    viewport: asset.viewport,
    deviceScaleFactor: asset.deviceScaleFactor,
    title: recipe.title,
    view: recipe.view,
    theme,
    route: asset.route,
    captureMode: asset.captureMode,
    sha256: digests[theme],
    sourceCommit: expected,
    capturedAt: asset.capturedAt,
    composition: 'Browser viewport, no pixel crop.',
  });
  derivatives.push({
    file: detail.file,
    theme,
    source: `../${target}`,
    width: detail.width,
    height: detail.height,
    sha256: sha(detailBuffer),
    composition:
      'Ritagli rettangolari accostati su fondo del pannello campionato dalla cattura. I pixel di ciascun ritaglio sono copiati senza ridimensionamento.',
    crops: detail.crops,
    alt: detail.alt,
  });
}
for (const old of [
  ...previous.assets.map((item) => item.file),
  ...previous.derivatives.map((item) => item.file),
])
  if (!installed.has(old))
    rmSync(join(root, 'public/visita', old), { force: true });
const provenance = {
  schemaVersion: 5,
  synthetic: true,
  sourceKind: 'development-revision',
  sourceCommit: expected,
  sourceFingerprint: receipt.sourceFingerprint,
  buildId: receipt.buildId ?? null,
  capture:
    'Runtime Web standalone di produzione costruito dalla revisione indicata, Chrome con rete limitata al loopback. Caso inventato di e2e/fixtures/concept-patient.ts con il nome e la data di riferimento definiti in scripts/caso-sito.mjs. Nessuna inferenza.',
  releaseBoundary:
    'Development revision; the capture does not describe a published release or prove native parity, inference or clinical qualification.',
  pixelEdits: false,
  inferenceRun: false,
  assets,
  developmentSource: previous.developmentSource,
  derivatives,
};
writeFileSync(
  join(root, 'public/visita/provenance.json'),
  JSON.stringify(provenance, null, 2) + '\n',
);
for (const chart of charts) writeFileSync(join(home, chart.output), chart.data);
writeFileSync(
  join(home, 'provenance.json'),
  JSON.stringify(homeReceipt, null, 2) + '\n',
);
console.log(
  `Installate ${captures.map(({ theme, asset }) => `${theme} ${asset.sha256.slice(0, 12)}`).join(', ')} di ${expected.slice(0, 12)}; dettagli ${derivatives.map((item) => item.sha256.slice(0, 12)).join(', ')}`,
);
