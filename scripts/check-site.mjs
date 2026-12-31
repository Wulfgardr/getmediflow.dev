import { dataCampione } from '../app/schedario/caso.mjs';
import { checkDuo } from './duo.mjs';
import { policyFor, policyIn } from './csp-meta.mjs';
import {
  compareMaterials,
  conceptMaterials,
  materialNames,
  materialsCss,
  productMaterials,
  recordContext,
  recordTokens,
  recordWiring,
  surfaceTokens,
} from './materials.mjs';
import { homedir } from 'node:os';
import {
  approvedDisclosure,
  approvedDisclosureEn,
} from '../app/italian-site-copy.mjs';
import {
  existsSync,
  readFileSync,
  readdirSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { resolve, relative, join, extname } from 'node:path';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { validateAtlas, sourceText, normalise } from './source-validation.mjs';
import { descriptions as atlasDescriptions } from './atlas-content.mjs';
import { readCodeSource } from './sync-codice.mjs';
import { deriveReleaseState, staleReleaseText } from './release-state.mjs';
import {
  checkCorrectionHistory,
  checkRepresentations,
  checkRecordSummary,
  checkSimulation,
  checkSimulationCase,
  checkSimulationLabels,
  productInterface,
} from './representations.mjs';
import {
  simulationCase,
  simulationCopy,
  steps,
} from '../app/simulation-copy.ts';

const sha = (value) => createHash('sha256').update(value).digest('hex');
const root = resolve(
  process.argv.find((argument) => argument.startsWith('--root='))?.slice(7) ??
    'dist/client',
);
const external = process.argv.includes('--external');
const fetchExternal = async (url, options) => {
  for (const attempt of [1, 2]) {
    try {
      return await fetch(url, {
        ...options,
        signal: AbortSignal.timeout(30000),
      });
    } catch (error) {
      if (attempt === 2) throw error;
    }
  }
};
const checkoutArgument = process.argv
  .find((argument) => argument.startsWith('--checkout='))
  ?.slice(11);
const checkout = resolve(checkoutArgument ?? '../medical-record-app');
const reportPath =
  process.argv.find((argument) => argument.startsWith('--report='))?.slice(9) ??
  '/tmp/site-090-links.json';
const walk = (directory) =>
  readdirSync(directory).flatMap((name) => {
    const path = join(directory, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
const files = walk(root);
const errors = [];
const links = new Map();
const pages = new Map();
const decode = (value) =>
  value
    .replaceAll('&amp;', '&')
    .replaceAll('&#x27;', "'")
    .replaceAll('&quot;', '"');
const authorName = /\bLeonardo\b/iu;
function displayedAuthorMention(html) {
  const body = html.match(/<body\b[^>]*>([\s\S]*?)<\/body>/i)?.[1] ?? '';
  const markup = body
    .replace(/<(script|style|template)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<address\b[^>]*>[\s\S]*?<\/address>/gi, (signature) =>
      signature.replace(/>\s*Leonardo Pegollo\s*(?=<)/gi, '>'),
    )
    .replace(
      />\s*(?:©|&copy;|&#169;|Copyright(?: ©)?)\s*(?:\d{4}(?:[–-]\d{4})?\s+)?Leonardo Pegollo\.?\s*(?=<)/gi,
      '>',
    );
  const attributes = [
    ...markup.matchAll(
      /\s(?:alt|title|aria-label|aria-description|aria-valuetext|placeholder)=(?:"([^"]*)"|'([^']*)')/gi,
    ),
  ].map((match) => decode(match[1] ?? match[2]));
  const text = decode(
    markup
      .replace(
        /<\/?(?:article|aside|blockquote|br|div|footer|h[1-6]|header|li|main|nav|p|section|td|th)\b[^>]*>/gi,
        ' ',
      )
      .replace(/<[^>]+>/g, ''),
  );
  return (
    authorName.test(text) || attributes.some((value) => authorName.test(value))
  );
}
const route = (path) =>
  '/' +
  relative(root, path)
    .replace(/index\.html$/, '')
    .replace(/\.html$/, '');
const add = (url, page, kind) => {
  if (!url || /^(data:|mailto:|tel:|javascript:)/i.test(url)) return;
  const resolved = new URL(decode(url), 'https://getmediflow.dev' + page);
  const key = resolved.href;
  if (!links.has(key)) links.set(key, { url: key, sources: [], kind });
  if (!links.get(key).sources.includes(page)) links.get(key).sources.push(page);
};
for (const path of files) {
  if (
    !['.html', '.js', '.css', '.json', '.svg', '.txt', '.rsc'].includes(
      extname(path),
    )
  )
    continue;
  const text = readFileSync(path, 'utf8');
  if (text.includes('\u2014')) errors.push(`${relative(root, path)}: U+2014`);
  if (text.includes('0.8.6'))
    errors.push(`${relative(root, path)}: stale 0.8.6`);
  if (extname(path) === '.html') {
    const page = route(path);
    if (displayedAuthorMention(text))
      errors.push(`Third-person author mention: ${page}`);
    pages.set(page.replace(/\/$/, '') || '/', {
      path,
      ids: new Set(
        [...text.matchAll(/\bid=["']([^"']+)["']/g)].map((match) =>
          decode(match[1]),
        ),
      ),
    });
    for (const match of text.matchAll(/\b(href|src|poster)=["']([^"']+)["']/g))
      add(match[2], page, match[1]);
    for (const match of text.matchAll(/\bsrcset=["']([^"']+)["']/g))
      for (const source of match[1].split(','))
        add(source.trim().split(/\s+/)[0], page, 'srcset');
  }
  if (extname(path) === '.css')
    for (const match of text.matchAll(/url\(["']?([^\s)"']+)["']?\)/g))
      add(match[1], '/' + relative(root, path), 'css');
}
for (const required of [
  '/',
  '/en',
  '/mappa',
  '/en/map',
  '/scheda',
  '/en/record',
  '/progetto',
  '/en/project',
  '/prototipo',
  '/en/simulation',
  '/novita',
  '/en/changes',
  '/come-fatto',
  '/en/how-its-made',
  '/404',
  '/en/404',
])
  if (!pages.has(required)) errors.push(`Missing exported page: ${required}`);
if (pages.has('/banco-design'))
  errors.push('Design workbench must not be exported');
for (const asset of [
  'mediflow.svg',
  'mediflow-grafite.svg',
  'product/pazienti-light.png',
  'product/pazienti-dark.png',
])
  if (!existsSync(join(root, asset))) errors.push(`Missing asset: ${asset}`);
const mapPath = join(root, 'mappa/atlas.json');
let map;
if (existsSync(mapPath)) {
  map = JSON.parse(readFileSync(mapPath, 'utf8'));
  const collect = (value) => {
    if (Array.isArray(value)) value.forEach(collect);
    else if (value && typeof value === 'object')
      Object.entries(value).forEach(([key, item]) => {
        if (key === 'url') add(item, '/mappa', 'repository');
        else collect(item);
      });
  };
  collect(map);
  if (map.guide.length !== 9)
    errors.push('Original guide must retain nine documents');
} else errors.push('Missing atlas dataset');
for (const [route, locale] of [
  ['/mappa', 'it'],
  ['/en/map', 'en'],
]) {
  const page = pages.get(route);
  if (!page || !map) continue;
  const html = readFileSync(page.path, 'utf8');
  const plain = (raw) => normalise(decode(raw.replace(/<[^>]+>/g, ' ')));
  for (const node of map.structures) {
    const title = html.match(
      new RegExp(`data-structure="${node.id}"[\\s\\S]*?<h3>([\\s\\S]*?)</h3>`),
    )?.[1];
    if (!title || plain(title) !== node.title[locale])
      errors.push(`Structure name mismatch: ${route}: ${node.id}`);
  }
  const text = plain(html);
  for (const flow of map.flows)
    if (!text.includes(normalise(flow.title[locale])))
      errors.push(`Missing path: ${route}: ${flow.id}`);
  const approved = map.descriptions.approval === 'approved';
  const [approvedText, pendingText] =
    locale === 'it'
      ? [
          'Le ho approvate io il',
          'La revisione attuale è in attesa di approvazione.',
        ]
      : ['I approved them on', 'The revised text is awaiting approval.'];
  const expected = approved
    ? `${approvedText} ${map.descriptions.approvedOn}.`
    : pendingText;
  const excluded = approved ? pendingText : approvedText;
  if (!text.includes(expected) || text.includes(excluded))
    errors.push(`Map approval status mismatch: ${String(route)}`);
  for (const first of map.flows)
    for (const [index, step] of first.nodes.entries())
      if (
        !html.includes(`data-step="${first.id}:${index}"`) ||
        !text.includes(normalise(step.title[locale]))
      )
        errors.push(`Missing step: ${route}: ${first.id}:${index}`);
}
let tracked;
if (map) {
  try {
    validateAtlas(map, checkout);
    tracked = new Set(
      execFileSync(
        'git',
        ['-C', checkout, 'ls-tree', '-r', '--name-only', map.revision],
        { encoding: 'utf8' },
      )
        .trim()
        .split('\n'),
    );
  } catch (error) {
    errors.push(`Cannot verify pinned source: ${error.message}`);
  }
}
try {
  const provenance = JSON.parse(
    readFileSync(join(root, 'development/provenance.json'), 'utf8'),
  );
  const usage = JSON.parse(
    readFileSync(join(root, 'development/usage.json'), 'utf8'),
  );
  const disclosure = JSON.parse(
    readFileSync(join(root, 'development/disclosure.json'), 'utf8'),
  );
  if (
    provenance.revision !== map?.revision ||
    disclosure.revision !== map?.revision
  )
    errors.push('Mixed source revisions');
  for (const [artifact, path] of Object.entries({
    atlas: 'mappa/atlas.json',
    usage: 'development/usage.json',
    disclosure: 'development/disclosure.json',
  })) {
    if (
      sha(readFileSync(join(root, path))) !==
      provenance.artifacts[`${artifact}Sha256`]
    )
      errors.push(`Artifact hash mismatch: ${artifact}`);
  }
  for (const item of provenance.sources)
    if (
      sha(sourceText(checkout, provenance.revision, item.path)) !== item.sha256
    )
      errors.push(`Source hash mismatch: ${item.path}`);
  if (
    readFileSync(join(root, 'development/usage.json'), 'utf8') !==
    sourceText(
      checkout,
      provenance.revision,
      'docs/data/development-usage.json',
    )
  )
    errors.push('Usage does not match pinned Git source');
  if (
    usage.scope !== 'mediflow' ||
    usage.snapshotDate !== provenance.tokenSnapshotDate
  )
    errors.push('Invalid usage scope or snapshot');
  for (const env of usage.environments)
    if (
      usage.history
        .filter((row) => row.environment === env.environment)
        .reduce((sum, row) => sum + row.tokens, 0) !== env.totalTokens
    )
      errors.push(`Usage total mismatch: ${env.environment}`);
  const total = usage.environments.reduce(
    (sum, row) => sum + row.totalTokens,
    0,
  );
  for (const [route, locale, phrases] of [
    [
      '/come-fatto',
      'it-IT',
      [
        approvedDisclosure,
        'Quando autorizzo',
        'I controlli obbligatori devono essere verdi.',
        'Nessun commento di review deve restare aperto.',
        'La verifica locale deve essere completata.',
      ],
    ],
    [
      '/en/how-its-made',
      'en-GB',
      [
        approvedDisclosureEn,
        'When I authorise',
        'Required checks must pass.',
        'No review comments may remain open.',
        'Local verification must be complete.',
      ],
    ],
  ]) {
    const page = pages.get(route);
    if (!page) continue;
    const html = readFileSync(page.path, 'utf8').replace(
      /<script\b[^>]*>[\s\S]*?<\/script>/gi,
      '',
    );
    const plain = normalise(decode(html.replace(/<[^>]+>/g, ' ')));
    const declaration =
      html.match(
        /<div\b[^>]*data-development-declaration[^>]*>([\s\S]*?)<\/div>/,
      )?.[1] ?? '';
    const text = normalise(decode(declaration.replace(/<[^>]+>/g, ' ')));
    if (
      !phrases.every((phrase) => text.includes(phrase)) ||
      !text.includes('Codex') ||
      !text.includes('Claude Code')
    )
      errors.push(`Missing development declaration: ${String(route)}`);
    if (
      !/<svg\b[^>]*data-usage-chart/.test(html) ||
      !html.includes(`data-usage-snapshot="${usage.snapshotDate}"`) ||
      !plain.includes(total.toLocaleString(locale))
    )
      errors.push(`Missing usage chart: ${String(route)}`);
    const labels = [
      ...html.matchAll(
        /<rect\b[^>]*class="usage-provider-\d+"[^>]*>\s*<title>([\s\S]*?)<\/title>/g,
      ),
    ].map((match) => normalise(decode(match[1].replace(/<!--.*?-->/g, ''))));
    const months = [
      ...new Set(usage.history.map((row) => row.date.slice(0, 7))),
    ];
    const providers = [...new Set(usage.history.map((row) => row.provider))];
    const expectedLabels = months.flatMap((month) =>
      providers.map((provider) => {
        const tokens = usage.history
          .filter(
            (row) => row.date.startsWith(month) && row.provider === provider,
          )
          .reduce((sum, row) => sum + row.tokens, 0);
        return `${month} · ${provider}: ${tokens.toLocaleString(locale)}`;
      }),
    );
    if (
      labels.length !== expectedLabels.length ||
      !expectedLabels.every((label) => labels.includes(label))
    )
      errors.push(`Missing usage chart labels: ${String(route)}`);
    const bars = [
      ...html.matchAll(
        /<rect\b[^>]*\bx="([\d.]+)"[^>]*\bwidth="([\d.]+)"[^>]*class="usage-provider-\d+"/g,
      ),
    ];
    if (
      !bars.length ||
      bars.some(
        ([, x, width]) => Number(x) < 65 || Number(x) + Number(width) > 880,
      )
    )
      errors.push(`Usage chart bars outside the plot: ${String(route)}`);
    const snapshot = new Date(`${usage.snapshotDate}T12:00:00Z`);
    const lastDay = new Date(
      Date.UTC(snapshot.getUTCFullYear(), snapshot.getUTCMonth() + 1, 0),
    ).getUTCDate();
    const partialName = snapshot.toLocaleDateString(locale, {
      month: 'long',
      timeZone: 'UTC',
    });
    const otherMonths = months
      .filter((month) => month !== usage.snapshotDate.slice(0, 7))
      .map((month) =>
        new Date(`${month}-01T12:00:00Z`).toLocaleDateString(locale, {
          month: 'long',
          timeZone: 'UTC',
        }),
      );
    const caption =
      html.match(/<figcaption>([\s\S]*?)<\/figcaption>/)?.[1] ?? '';
    const captionText = normalise(
      decode(caption.replace(/<[^>]+>/g, ' ')),
    ).toLowerCase();
    const partialWord = locale.startsWith('it') ? 'parziale' : 'partial';
    if (
      (snapshot.getUTCDate() < lastDay &&
        !captionText.includes(`${partialName.toLowerCase()} ${partialWord}`)) ||
      otherMonths.some((name) =>
        captionText.includes(`${name.toLowerCase()} ${partialWord}`),
      )
    )
      errors.push(`Usage chart partial month mismatch: ${String(route)}`);
    if (!html.includes(provenance.revision))
      errors.push(`Missing source revision: ${String(route)}`);
    const releaseLabel = provenance.release ?? provenance.previousRelease;
    if (
      !releaseLabel ||
      !plain.includes(releaseLabel) ||
      (!provenance.release && /È la release|This is release/.test(plain))
    )
      errors.push(`Release status mismatch: ${String(route)}`);
  }
} catch (error) {
  errors.push(`Development provenance validation failed: ${error.message}`);
}
function pagePlain(route) {
  const body =
    readFileSync(pages.get(route).path, 'utf8').match(
      /<body\b[^>]*>([\s\S]*?)<\/body>/i,
    )?.[1] ?? '';
  return normalise(
    decode(
      body
        .replace(/<(script|style|template)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ')
        .replace(/<[^>]+>/g, ' '),
    ),
  );
}
try {
  const snapshot = JSON.parse(readFileSync('app/riga/codice.json', 'utf8'));
  const expected = readCodeSource(checkout, snapshot.revision);
  if (JSON.stringify(snapshot) !== JSON.stringify(expected))
    errors.push('Code file counts differ from the pinned Git tree');
  for (const route of ['/mappa', '/en/map']) {
    const text = pagePlain(route);
    if (!text.includes(snapshot.revision.slice(0, 9)))
      errors.push(`Code snapshot source missing on ${route}`);
    for (const count of Object.values(snapshot.counts))
      if (!text.includes(String(count)))
        errors.push(`Code file count ${count} missing on ${route}`);
  }
} catch (error) {
  errors.push(`Code snapshot verification failed: ${error.message}`);
}

const materialNotes = [];
try {
  const materials = JSON.parse(
    readFileSync(resolve('app/simulation-materials.json'), 'utf8'),
  );
  if (
    readFileSync(resolve('app/simulation-tokens.css'), 'utf8') !==
    materialsCss(materials)
  )
    errors.push(
      'app/simulation-tokens.css differs from app/simulation-materials.json: run scripts/materials.mjs --write',
    );
  const concept =
    process.argv.find((value) => value.startsWith('--concept='))?.slice(10) ??
    join(homedir(), 'Antigravity', materials.source);
  if (existsSync(concept)) {
    const html = readFileSync(concept, 'utf8');
    if (createHash('sha256').update(html).digest('hex') !== materials.sha256)
      errors.push(
        `${concept} changed after app/simulation-materials.json: compare and run scripts/materials.mjs --write`,
      );
    errors.push(
      ...compareMaterials(materials, conceptMaterials(html), materialNames).map(
        (difference) =>
          `Simulation material differs from the v2 concept: ${difference}`,
      ),
    );
  } else
    materialNotes.push(
      `v2 concept not found at ${concept}: tokens checked only against the product`,
    );
  const [capture] = JSON.parse(
    readFileSync(join(root, 'visita/provenance.json'), 'utf8'),
  ).assets;
  const at = capture.sourceCommit.slice(0, 9);
  const product = productMaterials(
    sourceText(checkout, capture.sourceCommit, 'app/lume-tokens.css'),
  );
  const dedicated = surfaceTokens.every((name) =>
    product.sources[name]?.startsWith('record-'),
  );
  let context = { wired: false, missing: recordWiring, minWidth: null };
  try {
    context = recordContext(
      sourceText(
        checkout,
        capture.sourceCommit,
        'components/runtime-twin-workspace.module.css',
      ),
    );
  } catch {}
  if (dedicated && !context.wired)
    errors.push(
      `Record tokens exist at ${at} but the record workspace does not apply them: ${context.missing.join(', ')}`,
    );
  const shown = dedicated && context.wired;
  errors.push(
    ...compareMaterials(
      materials,
      product,
      shown ? [...recordTokens, ...surfaceTokens] : recordTokens,
    ).map(
      (difference) =>
        `Simulation material differs from the record shown at ${at}: ${difference}`,
    ),
  );
  if (shown)
    materialNotes.push(
      context.minWidth
        ? `Record canvas applies from ${String(context.minWidth)} px in ${context.selector}`
        : `Record surfaces apply in ${context.selector}`,
    );
  else
    materialNotes.push(
      ...compareMaterials(materials, product, surfaceTokens).map(
        (difference) =>
          `Surface not yet adopted by the product at ${at}: ${difference}`,
      ),
    );
  if (
    JSON.parse(readFileSync(join(root, 'product/release.json'), 'utf8'))
      .stage === 'published'
  )
    errors.push(...materialNotes.filter((note) => note.startsWith('Surface')));
} catch (error) {
  errors.push(`Material check failed: ${error.message}`);
}
if (
  map &&
  JSON.stringify(map.descriptions) !== JSON.stringify(atlasDescriptions)
)
  errors.push(
    `Atlas descriptions differ from scripts/atlas-content.mjs (exported ${map.descriptions?.approval}, source ${atlasDescriptions.approval}): run scripts/sync-release.mjs`,
  );
try {
  const state = JSON.parse(
    readFileSync(join(root, 'product/release.json'), 'utf8'),
  );
  const expected = deriveReleaseState(checkout, map.revision);
  if (JSON.stringify(state) !== JSON.stringify(expected))
    errors.push(
      `Release state differs from MediFlow at ${map.revision}: expected ${JSON.stringify(expected)}`,
    );
  for (const page of pages.keys())
    for (const stale of staleReleaseText(expected, pagePlain(page)))
      errors.push(`Release text: ${page}: ${stale}`);
  errors.push(
    ...checkDuo(
      JSON.parse(readFileSync(join(root, 'discesa/provenance.json'), 'utf8')),
      checkout,
      map.revision,
    ),
    ...checkRepresentations({
      root,
      pages,
      release: expected,
      plainText: pagePlain,
    }),
  );
  const [shownCapture] = JSON.parse(
    readFileSync(join(root, 'visita/provenance.json'), 'utf8'),
  ).assets;
  const interfaceRevision = shownCapture.sourceCommit;
  const product = productInterface((path) =>
    sourceText(checkout, interfaceRevision, path),
  );
  const recordExamples = JSON.parse(
    readFileSync(join(root, 'scheda/provenance.json'), 'utf8'),
  );
  if (
    recordExamples.fixtureHash !== sha(product.fixture) ||
    recordExamples.displayName !== simulationCase.patient.name ||
    recordExamples.exampleDate !== dataCampione.slice(0, 10) ||
    recordExamples.pixelEdits !== false
  )
    errors.push(
      'The example record does not match the synthetic case used in the simulation',
    );
  const shownRecord = JSON.parse(
    readFileSync(join(root, 'discesa/provenance.json'), 'utf8'),
  ).sourceCommit;
  const shownProduct = productInterface((path) =>
    sourceText(checkout, shownRecord, path),
  );
  errors.push(
    ...checkSimulation({
      product: shownProduct,
      simulation: { ...simulationCopy, steps },
    }),
    ...checkSimulationCase({
      fixture: product.fixture,
      sample: simulationCase,
      capturedAt: dataCampione,
    }),
    ...checkRecordSummary({
      read: (path) => sourceText(checkout, interfaceRevision, path),
      copy: simulationCopy,
      plainText: pagePlain,
      routes: ['/prototipo', '/en/simulation'],
    }),
    ...checkSimulationLabels({
      copy: simulationCopy.it,
      contains: (text) => {
        try {
          execFileSync(
            'git',
            [
              '-C',
              checkout,
              'grep',
              '-q',
              '-F',
              '-e',
              text,
              interfaceRevision,
              '--',
              'components',
              'app',
            ],
            { stdio: 'ignore' },
          );
          return true;
        } catch {
          return false;
        }
      },
    }),
  );
  errors.push(
    ...checkCorrectionHistory({
      pages,
      plainText: pagePlain,
      revision: map.revision,
      isAncestor: (ancestor, descendant) => {
        try {
          execFileSync('git', [
            '-C',
            checkout,
            'merge-base',
            '--is-ancestor',
            ancestor,
            descendant,
          ]);
          return true;
        } catch {
          return false;
        }
      },
    }),
  );
} catch (error) {
  errors.push(`Release state validation failed: ${error.message}`);
}
for (const [route, { path }] of pages) {
  const html = readFileSync(path, 'utf8');
  const policy = policyIn(html);
  if (
    !html.includes(
      '<head><meta charSet="utf-8"/><meta http-equiv="Content-Security-Policy"',
    )
  )
    errors.push(
      `Content-Security-Policy must follow the charset at the top of <head>: ${route}`,
    );
  else if (policy !== policyFor(html))
    errors.push(
      `Content-Security-Policy hashes differ from the inline scripts: ${route} (run node scripts/csp-meta.mjs)`,
    );
  else if (/frame-ancestors|report-uri|report-to|sandbox/.test(policy))
    errors.push(
      `Content-Security-Policy in HTML carries header-only directives: ${route}`,
    );
}
const results = [];
for (const link of links.values()) {
  const parsed = new URL(link.url);
  if (parsed.origin === 'https://getmediflow.dev') {
    const pathname = decodeURIComponent(parsed.pathname);
    const normalized = pathname.replace(/\/$/, '') || '/';
    const page = pages.get(normalized);
    const target = resolve(root, '.' + pathname);
    let status =
      page ||
      (target.startsWith(root + '/') &&
        existsSync(target) &&
        statSync(target).isFile())
        ? 'ok'
        : 'broken';
    if (
      status === 'ok' &&
      parsed.hash &&
      page &&
      !page.ids.has(decodeURIComponent(parsed.hash.slice(1)))
    )
      status = 'missing-anchor';
    if (status !== 'ok') errors.push(`${status}: ${link.url}`);
    results.push({ ...link, status });
    continue;
  }
  const pinned = parsed.pathname.match(
    /^\/Wulfgardr\/mediflow\/(blob|tree)\/([a-f0-9]{40})\/(.+)$/,
  );
  if (
    parsed.hostname === 'github.com' &&
    pinned &&
    tracked &&
    pinned[2] === map.revision
  ) {
    const path = decodeURIComponent(pinned[3]);
    const exists =
      pinned[1] === 'blob'
        ? tracked.has(path)
        : [...tracked].some((file) => file.startsWith(path + '/'));
    if (!exists) errors.push(`Missing pinned source: ${path}`);
    results.push({
      ...link,
      status: exists ? 'verified-git-object' : 'broken',
      http: 'not-requested',
    });
    continue;
  }
  if (!external) {
    results.push({ ...link, status: 'http-not-checked' });
    continue;
  }
  try {
    let response = await fetchExternal(link.url, {
      method: 'HEAD',
      redirect: 'follow',
    });
    if (response.status === 405)
      response = await fetchExternal(link.url, { redirect: 'follow' });
    const status = response.ok
      ? 'ok'
      : [401, 403, 429].includes(response.status)
        ? 'http-unverified'
        : 'broken';
    results.push({
      ...link,
      status,
      http: response.status,
      finalUrl: response.url,
    });
    if (status === 'broken')
      errors.push(`HTTP ${response.status}: ${link.url}`);
    await response.body?.cancel();
  } catch (error) {
    results.push({
      ...link,
      status: 'network-unverified',
      reason: error.cause?.code ?? error.message,
    });
  }
}
const report = {
  root,
  checkedAt: new Date().toISOString(),
  pages: pages.size,
  links: results.length,
  errors,
  unresolvedExternal: results.filter((result) =>
    ['network-unverified', 'http-unverified', 'http-not-checked'].includes(
      result.status,
    ),
  ).length,
  results,
};
writeFileSync(reportPath, JSON.stringify(report, null, 2) + '\n');
console.log(
  JSON.stringify(
    {
      pages: report.pages,
      links: report.links,
      errors,
      materialNotes,
      unresolvedExternal: report.unresolvedExternal,
      report: reportPath,
    },
    null,
    2,
  ),
);
process.exitCode = errors.length ? 1 : report.unresolvedExternal ? 2 : 0;
