import { schermate, viste } from '../app/schedario/viste.ts';
import { casoSito } from './caso-sito.mjs';
import { poses } from './duo.mjs';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { testi } from '../app/riga/testi.ts';
import { captureViews } from '../app/capture-views.mjs';

const homes = ['/', '/en'];
const illustration = (name) => [
  { asset: `/visita/tavole/${name}.svg`, kind: 'illustration', routes: ['/'] },
  {
    asset: `/visita/tavole/en/${name}.svg`,
    kind: 'illustration',
    routes: ['/en'],
  },
];

export const representations = [
  ...[
    'portone',
    'borsa-aperta',
    'tavolo',
    'borsa-chiusa',
    'strada',
    'scrivania',
  ].flatMap(illustration),
  {
    kind: 'html-simulation',
    surface: 'MediFlow Web · Nuova voce · Scrivi, Rivedi, Registrata',
    routes: ['/prototipo', '/en/simulation'],
    disclosure: {
      '/prototipo': 'Il caso è inventato.',
      '/en/simulation': 'The case is invented.',
    },
  },
];

const sha = (path) =>
  createHash('sha256').update(readFileSync(path)).digest('hex');

export function checkRepresentations({ root, pages, release, plainText }) {
  const errors = [];
  const visita = JSON.parse(
    readFileSync(join(root, 'visita/provenance.json'), 'utf8'),
  );
  const [capture] = visita.assets;
  const view = captureViews[capture.view];
  if (!view)
    errors.push(
      `visita/provenance.json: view «${capture.view}» is not one of ${Object.keys(captureViews).join(', ')}`,
    );
  if (new Set(visita.assets.map((asset) => asset.sourceCommit)).size !== 1)
    errors.push('visita/provenance.json mixes captures of different revisions');
  if (new Set(visita.assets.map((asset) => asset.view)).size !== 1)
    errors.push('visita/provenance.json mixes captures of different views');
  const discesa = JSON.parse(
    readFileSync(join(root, 'discesa/provenance.json'), 'utf8'),
  );
  if (discesa.sourceCommit !== capture.sourceCommit)
    errors.push('Web record and entry composer revisions differ');
  for (const [name, view] of [
    ['scheda', 'patient-record'],
    ['scheda-mobile', 'patient-record-mobile'],
  ]) {
    const images = ['light', 'dark'].map((theme) =>
      discesa.assets.find((item) => item.file === name + '-' + theme + '.webp'),
    );
    if (
      !images.every((item) => item?.surface === 'Web' && item.view === view) ||
      images[0].sha256 === images[1].sha256
    )
      errors.push('Incomplete or inconsistent Web screenshots: ' + name);
  }
  for (const route of homes) {
    const raw = readFileSync(pages.get(route).path, 'utf8');
    for (const asset of discesa.assets) {
      if (!raw.includes('src="/discesa/' + asset.file + '"'))
        errors.push('Missing interface image on ' + route + ': ' + asset.file);
    }
  }
  const record = JSON.parse(
    readFileSync(join(root, 'scheda/provenance.json'), 'utf8'),
  );
  const recordRoutes = ['/scheda', '/en/record'];
  const recordAssets = [];
  const illustrations = [];
  if (
    record.synthetic !== true ||
    record.sourceCommit !== discesa.sourceCommit ||
    record.fixture !== 'e2e/fixtures/concept-patient.ts'
  )
    errors.push(
      'The record must use synthetic data at the same revision as the home page',
    );
  for (const v of viste)
    for (const mobile of [false, true]) {
      const name = v + (mobile ? '-390' : '');
      const file = join(root, 'scheda', name + '.png');
      const entry = record.assets[name];
      if (
        !entry ||
        !existsSync(file) ||
        sha(file) !== entry.sha256 ||
        entry.width !== (mobile ? 780 : 2880) ||
        entry.height !== (mobile ? 1688 : 1800)
      ) {
        errors.push('Record screenshot integrity failure: ' + name);
        continue;
      }
      const png = readFileSync(file);
      if (
        png.readUInt32BE(16) !== entry.width ||
        png.readUInt32BE(20) !== entry.height
      )
        errors.push('Record image dimensions differ: ' + name);
      recordAssets.push([
        '/scheda/' + name + '.png',
        {
          routes: recordRoutes,
          alt: { it: schermate[v].it[1], en: schermate[v].en[1] },
        },
      ]);
    }
  const approved = new Set(
    recordAssets.map(([path]) => path.slice(8)).concat('provenance.json'),
  );
  if (
    readdirSync(join(root, 'scheda')).some((file) => !approved.has(file)) ||
    Object.keys(record.assets).length !== 12
  )
    errors.push('Unexpected asset in record gallery');
  for (const [locale, route] of [
    ['it', '/'],
    ['en', '/en'],
  ]) {
    for (const size of ['piccolo', 'grande'])
      for (let i = 0; i < 9; i++) {
        const file = `/schedario/${locale}/${size}-${i}.webp`;
        if (!existsSync(join(root, file)))
          errors.push('Missing index card: ' + file);
        illustrations.push([
          file,
          { routes: [route], alt: { it: '', en: '' } },
        ]);
      }
    if (readdirSync(join(root, 'schedario', locale)).length !== 18)
      errors.push('Unexpected index card assets: ' + locale);
  }
  for (const route of recordRoutes) {
    const raw = readFileSync(pages.get(route).path, 'utf8');
    if (
      !raw.includes(record.sourceCommit.slice(0, 9)) ||
      !raw.includes('/scheda/visita-390.png') ||
      !raw.includes('/scheda/visita.png')
    )
      errors.push('Missing record source or capture on ' + route);
  }
  const listed = new Map([
    ...recordAssets,
    ...illustrations,
    ...discesa.assets.map((asset) => {
      const pose = asset.file
        .replace(/^duo-/, '')
        .replace(/-(light|dark)\.webp$/, '');
      const key =
        asset.surface === 'Web'
          ? asset.view === 'patient-record-mobile'
            ? 'mobileAlt'
            : 'chartAlt'
          : poses[pose]?.[0];
      return [
        `/discesa/${asset.file}`,
        { routes: homes, alt: { it: testi.it[key], en: testi.en[key] } },
      ];
    }),
    ...representations
      .filter((item) => item.asset)
      .map((item) => [item.asset, item]),
    ...visita.assets.map((asset) => [
      resolve('/visita', asset.file),
      { routes: homes, alt: view?.alt },
    ]),
    ...visita.derivatives.map((derivative) => [
      `/visita/${derivative.file}`,
      { routes: homes, alt: derivative.alt },
    ]),
  ]);
  for (const [route, { path }] of pages)
    for (const match of readFileSync(path, 'utf8').matchAll(/<img\b[^>]*>/g)) {
      const src = match[0].match(/\ssrc="([^"]+)"/)?.[1];
      const alt = match[0]
        .match(/\salt="([^"]*)"/)?.[1]
        ?.replaceAll('&#x27;', "'")
        .replaceAll('&quot;', '"')
        .replaceAll('&amp;', '&');
      const item = listed.get(src);
      if (!item)
        errors.push(
          `Unlisted interface representation ${src} on ${route}: add it to scripts/representations.mjs or visita/provenance.json`,
        );
      else if (!item.routes.includes(route))
        errors.push(`Representation ${src} is not expected on ${route}`);
      else if (
        item.alt &&
        alt !==
          item.alt[route === '/en' || route.startsWith('/en/') ? 'en' : 'it']
      )
        errors.push(`Alt of ${src} on ${route} differs from its view`);
    }
  const capturePaths = new Set();
  for (const asset of visita.assets) {
    const capturePath = resolve(root, 'visita', asset.file);
    capturePaths.add(capturePath);
    if (!existsSync(capturePath) || sha(capturePath) !== asset.sha256)
      errors.push(
        `Capture hash differs from visita/provenance.json: ${asset.file}`,
      );
  }
  for (const derivative of visita.derivatives) {
    const file = join(root, 'visita', derivative.file);
    if (!existsSync(file) || sha(file) !== derivative.sha256)
      errors.push(
        `Derivative hash differs from visita/provenance.json: ${derivative.file}`,
      );
    if (!capturePaths.has(resolve(root, 'visita', derivative.source)))
      errors.push(
        `Derivative ${derivative.file} does not come from the recorded capture`,
      );
  }
  const product = JSON.parse(
    readFileSync(join(root, 'product/provenance.json'), 'utf8'),
  );
  for (const asset of product.assets) {
    const file = join(root, 'product', asset.file);
    if (!existsSync(file))
      errors.push(
        `product/provenance.json lists a missing file: ${asset.file}`,
      );
    else if (sha(file) !== asset.sha256)
      errors.push(`Product capture hash mismatch: ${asset.file}`);
  }
  for (const asset of discesa.assets) {
    const file = join(root, 'discesa', asset.file);
    if (!discesa.synthetic || !existsSync(file) || sha(file) !== asset.sha256)
      errors.push(`Discesa capture hash or provenance mismatch: ${asset.file}`);
  }
  const short = discesa.sourceCommit.slice(0, 8);
  const atRelease =
    release.stage === 'published' && discesa.sourceCommit === release.revision;
  for (const route of homes) {
    const text = plainText(route);
    if (!text.includes(short))
      errors.push(
        `Capture caption on ${route} does not name its source ${short}`,
      );
  }
  if (release.stage === 'published' && !atRelease)
    errors.push(
      `Diary capture comes from ${short}, not from the ${release.published} release ${release.revision.slice(0, 9)}: recapture it at the release SHA (see GO-0.9.1.md)`,
    );
  for (const route of ['/', '/en', '/novita', '/en/changes']) {
    const text = plainText(route);
    for (const sentence of text.split(/(?<=\.)\s/))
      if (
        /whisper/i.test(sentence) &&
        /dett|dictat/i.test(sentence) &&
        (!sentence.includes('browser') ||
          !/servizio locale|local service/i.test(sentence))
      )
        errors.push(
          `Dictation uses a local service from the browser: name both on ${route}: «${sentence}»`,
        );
  }
  for (const item of representations.filter((entry) => entry.disclosure))
    for (const [route, phrase] of Object.entries(item.disclosure))
      if (!plainText(route).includes(phrase))
        errors.push(`Simulation ${route} must say it is invented: «${phrase}»`);
  return errors;
}

export function productInterface(read) {
  const workspace = read('components/runtime-twin-workspace.tsx');
  const navigation = [
    ...workspace
      .split('const destinations = [')[1]
      .split('];')[0]
      .matchAll(/label: '([^']+)'/g),
  ].map((match) => match[1]);
  const groupRule = workspace.match(
    /index === (\d+) \|\| index === (\d+)\) \? <span className=\{styles\.railGroup\}>\{index === \d+ \? '([^']+)' : '([^']+)'\}/,
  );
  const proposals = workspace.match(
    /className=\{styles\.proposalNav\}>\s*<span className=\{styles\.railGroup\}>([^<]+)<\/span>[\s\S]*?<span>([^<]+)<\/span>/,
  );
  const groups = groupRule
    ? [
        [groupRule[3], navigation.slice(+groupRule[1], +groupRule[2])],
        [groupRule[4], navigation.slice(+groupRule[2])],
        ...(proposals ? [[proposals[1], [proposals[2]]]] : []),
      ]
    : [['', navigation]];
  const composerSteps = [
    ...new Set(
      [
        ...read('components/patient-entry-composer.tsx').matchAll(
          /<li[^>]*>(\d) · ([^<]+)<\/li>/g,
        ),
      ].map((match) => `${match[1]} · ${match[2]}`),
    ),
  ];
  if (!navigation.length || !composerSteps.length)
    throw new Error(
      'Cannot read the Web navigation or the entry composer steps',
    );
  return {
    navigation,
    mobileMore:
      workspace.includes('destinations.slice(3)') &&
      workspace.includes('<span>Altro</span>'),
    groups,
    composerSteps,
    fixture: casoSito(read('e2e/fixtures/concept-patient.ts')),
  };
}

const italianNumber = (value, digits) =>
  value.toLocaleString('it-IT', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
const dayBefore = (capturedAt, days) => {
  const date = new Date(capturedAt);
  date.setUTCDate(date.getUTCDate() - days);
  return date;
};
const ddmmyyyy = (date) =>
  `${String(date.getUTCDate()).padStart(2, '0')}/${String(date.getUTCMonth() + 1).padStart(2, '0')}/${date.getUTCFullYear()}`;

export function checkSimulationCase({ fixture, sample, capturedAt }) {
  const errors = [];
  const need = (text, what) => {
    if (!fixture.includes(text))
      errors.push(
        `Simulation ${what} is not in e2e/fixtures/concept-patient.ts: «${text}»`,
      );
  };
  const [day, month, year] = sample.patient.birthDate.split('/');
  need(
    'taxCode = demoIdentifier(' + sample.patient.demoId + ')',
    'demo identifier',
  );
  need(`birthDate: '${year}-${month}-${day}'`, 'birth date');
  const [last, first] = sample.patient.name.split(' ');
  need(`firstName: '${first}', lastName: '${last}'`, 'name');
  need(
    `exemptions: await seal([${sample.patient.exemptions
      .split(', ')
      .map((code) => `'${code}'`)
      .join(', ')}])`,
    'exemptions',
  );
  need(`substance: '${sample.patient.allergy}'`, 'allergy');
  need('isAdi: true', 'home care');
  for (const item of sample.problems) {
    const [d, m, y] = item.since.split('/');
    need(
      `{ code: '${item.code}', description: '${item.name}', date: '${y}-${m}-${d}' }`,
      'problem',
    );
  }
  for (const item of sample.therapies)
    need(
      `['${item.name}', '${item.dose}', 'active', ${item.updated}]`,
      'treatment',
    );
  need(
    `['${sample.suspended.name}', '${sample.suspended.dose}', 'suspended', true]`,
    'suspended treatment',
  );
  need(
    `motivation: await seal('${sample.suspended.indication}')`,
    'clinical note',
  );
  const daysRule = fixture.match(
    /const days = code === '([\d-]+)' \? \[(\d+), (\d+)\] : \[(\d+), (\d+)\]/,
  );
  const recentDay = (code) =>
    daysRule ? (code === daysRule[1] ? +daysRule[3] : +daysRule[5]) : 9;
  const rows = new Map(
    [
      ...fixture.matchAll(
        /\['([\d-]+)', '[^']+', '([^']+)', ([\d.]+), ([\d.]+), (?:'[\d.]+'|null)\]/g,
      ),
    ].map(([, code, unit, , recent]) => [code, { unit, recent }]),
  );
  for (const item of sample.measures) {
    const row = rows.get(item.code);
    const digits = (row?.recent.split('.')[1] ?? '').length;
    const value = row && `${italianNumber(+row.recent, digits)} ${row.unit}`;
    const date = ddmmyyyy(dayBefore(capturedAt, recentDay(item.code)));
    if (!row || item.value !== value || item.date !== date)
      errors.push(
        `Simulation measure ${item.label} ${item.value} ${item.date} differs from the fixture (${value} ${date})`,
      );
  }
  const dated = (days) => ddmmyyyy(dayBefore(capturedAt, days));
  const fixtureEntries = new Map(
    [
      ...fixture.matchAll(
        /\[(\d+), (\d+), '(\w+)', '([^']+)', '[^']+', '([^']+)'\]/g,
      ),
    ].map(([, day, hour, kind, author, text]) => [
      text,
      {
        kind,
        author,
        day: dated(+day).slice(0, 5),
        time: `${hour.padStart(2, '0')}:00`,
      },
    ]),
  );
  for (const entry of sample.diary) {
    const row = fixtureEntries.get(entry.it);
    const shown = `${entry.kind} ${entry.author} ${entry.day} ${entry.time}`;
    const expected = row && `${row.kind} ${row.author} ${row.day} ${row.time}`;
    if (shown !== expected)
      errors.push(
        `Simulation diary entry «${entry.it}» shows ${shown}, the fixture gives ${expected ?? 'no such entry'}`,
      );
  }
  for (const [what, shown, expected] of [
    ['last visit', sample.lastVisit.date, dated(15)],
    ['potassium', sample.potassium.date, dated(9)],
  ])
    if (shown !== expected)
      errors.push(
        `Simulation ${what} ${shown} differs from the capture day minus the fixture offset (${expected})`,
      );
  return errors;
}

export function checkRecordSummary({ read, copy, plainText, routes }) {
  const panel = read('components/patient-synoptic-sheet.tsx');
  const summary = read('components/patient-five-lines.tsx');
  const titles = read('lib/patient-summary-moments.ts');
  const errors = [];
  if (
    !panel.includes('<PatientFiveLines ') ||
    !summary.includes('summaryInFiveLines(summary)') ||
    !titles.includes("da_sapere: '" + copy.it.essential + "'")
  )
    errors.push(
      'Simulation summary differs from the patient record at the capture revision',
    );
  for (const path of routes) {
    const text = plainText(path);
    if (!text.includes(copy[path.startsWith('/en/') ? 'en' : 'it'].essential))
      errors.push('Missing patient summary on ' + path);
    if (
      /Smart Import|Apri il Quadro|Nessuna proposta da rivedere|Open the overview|No proposal to review/i.test(
        text,
      )
    )
      errors.push('Obsolete proposal panel on ' + path);
  }
  return errors;
}

export function checkSimulationLabels({ copy, contains }) {
  const labels = [
    copy.newEntry,
    copy.closeEntry,
    copy.adi,
    copy.lastVisit,
    copy.columns.changed,
    copy.sinceLastVisit,
    copy.since,
    copy.detail.current,
    copy.detail.before,
    copy.detail.beforeValue,
    copy.detail.note,
    copy.detail.sameDay,
    copy.checks,
    copy.noChecks,
    copy.documents,
    copy.noDocuments,
    copy.updated,
    copy.suspended,
    copy.outOfRange,
    copy.recordedBy,
    copy.draftLabel,
    copy.draftState,
    copy.register,
  ];
  return labels
    .filter(
      (label) => !contains(label) && !contains(label.replaceAll("'", '&apos;')),
    )
    .map(
      (label) =>
        `Simulation label «${label}» is not in the MediFlow Web components at the capture revision`,
    );
}

export function checkSimulation({ product, simulation }) {
  const errors = [];
  const shown = Object.values(simulation.it.areas);
  if (JSON.stringify(shown) !== JSON.stringify(product.navigation))
    errors.push(
      `Simulation sidebar ${JSON.stringify(shown)} differs from the Web navigation ${JSON.stringify(product.navigation)} in components/runtime-twin-workspace.tsx`,
    );
  if (!product.mobileMore || simulation.it.more !== 'Altro')
    errors.push('Simulation compact navigation differs from the Web menu');
  const keys = Object.keys(simulation.it.areas);
  const shownGroups = [['', shown]];
  if (JSON.stringify(shownGroups) !== JSON.stringify(product.groups))
    errors.push(
      `Simulation sidebar groups ${JSON.stringify(shownGroups)} differ from the record rail ${JSON.stringify(product.groups)}`,
    );
  if (Object.keys(simulation.en.areas).join() !== keys.join())
    errors.push('Simulation sidebar areas differ between Italian and English');
  const shownSteps = simulation.steps.map(
    (step, index) => `${index + 1} · ${simulation.it.stepLabels[step]}`,
  );
  if (JSON.stringify(shownSteps) !== JSON.stringify(product.composerSteps))
    errors.push(
      `Simulation steps ${JSON.stringify(shownSteps)} differ from the entry composer ${JSON.stringify(product.composerSteps)} in components/patient-entry-composer.tsx`,
    );
  return errors;
}

export const correctionHistory = { verifiedAt: null };

const correctionHistoryWords = [
  'storico delle modifiche',
  'storico delle rettifiche',
  'storico delle voci',
  'autore e storico',
  'cronologia delle rettifiche',
  'testo precedente',
  'history of changes',
  'history of entries',
  'author and history',
  'correction history',
  'previous text',
];

export function checkCorrectionHistory({
  pages,
  plainText,
  isAncestor,
  revision,
}) {
  const verified =
    correctionHistory.verifiedAt &&
    isAncestor(correctionHistory.verifiedAt, revision);
  if (verified) return [];
  return [...pages.keys()].flatMap((route) =>
    correctionHistoryWords
      .filter((words) => plainText(route).toLowerCase().includes(words))
      .map(
        (words) =>
          `Correction history (WUL-912) is not verified at ${revision.slice(0, 9)}: «${words}» on ${route}. Set correctionHistory.verifiedAt in scripts/representations.mjs to the verified revision first`,
      ),
  );
}
