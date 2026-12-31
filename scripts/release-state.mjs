import { sourceGit, sourceText } from './source-validation.mjs';

const RELEASES = 'https://github.com/Wulfgardr/mediflow/releases/tag/';
const SCHEMA_SOURCE = 'lib/sqlite-schema-open.ts';
const APP_SOURCE =
  'native/MediFlowAppleApp/MediFlowAppleApp.xcodeproj/project.pbxproj';
const SUPERSEDED = /^## .*contratto superato\s*$/m;
const CONTRACT = /^docs\/releases\/(\d+\.\d+\.\d+)-contract\.md$/;

const git = (checkout, ...args) => {
  try {
    return sourceGit(checkout, ...args).trim();
  } catch {
    return '';
  }
};
const version = (tag) => tag.replace(/^v/, '');
const compare = (left, right) => {
  const a = left.split('.').map(Number);
  const b = right.split('.').map(Number);
  return a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
};

export function schemaAt(checkout, revision) {
  const match = sourceText(checkout, revision, SCHEMA_SOURCE).match(
    /export const CURRENT_SQLITE_SCHEMA_VERSION = (\d+);/,
  );
  if (!match)
    throw new Error(
      `Missing CURRENT_SQLITE_SCHEMA_VERSION in ${SCHEMA_SOURCE} at ${revision}`,
    );
  return Number(match[1]);
}

export function appAt(checkout, revision) {
  const text = sourceText(checkout, revision, APP_SOURCE);
  const only = (key) => {
    const values = [
      ...new Set(
        [...text.matchAll(new RegExp(`${key} = ([^;]+);`, 'g'))].map(
          (match) => match[1],
        ),
      ),
    ];
    if (values.length !== 1)
      throw new Error(
        `Expected one ${key} in ${APP_SOURCE} at ${revision}, found ${values.join(', ') || 'none'}`,
      );
    return values[0];
  };
  return {
    source: APP_SOURCE,
    version: only('MARKETING_VERSION'),
    build: Number(only('CURRENT_PROJECT_VERSION')),
  };
}

const publishedRefs = 'refs/remotes/origin/published-releases/';
const preferredRef = (checkout, tag) =>
  git(checkout, 'rev-parse', '--verify', publishedRefs + tag)
    ? publishedRefs + tag
    : tag;

const releaseAt = (checkout, revision) =>
  (
    git(
      checkout,
      'for-each-ref',
      '--format=%(refname:strip=4)',
      '--points-at',
      revision,
      publishedRefs,
    ) || git(checkout, 'tag', '--points-at', revision, '--list', 'v*')
  )
    .split('\n')
    .filter(Boolean)
    .sort((a, b) => compare(version(a), version(b)))
    .at(-1) ?? null;

const latestTagByDate = (checkout, revision) => {
  const revisionTime = Number(
    git(checkout, 'show', '-s', '--format=%ct', revision),
  );
  return (
    git(checkout, 'tag', '--list', 'v*')
      .split('\n')
      .filter(
        (tag) =>
          tag &&
          Number(
            git(checkout, 'show', '-s', '--format=%ct', `${tag}^{commit}`),
          ) <= revisionTime,
      )
      .sort((a, b) => compare(version(a), version(b)))
      .at(-1) ?? null
  );
};

const latestTagBefore = (checkout, revision) =>
  git(
    checkout,
    'for-each-ref',
    '--format=%(refname:strip=4)',
    '--sort=-version:refname',
    `--merged=${revision}`,
    publishedRefs,
  ).split('\n')[0] ||
  git(
    checkout,
    'describe',
    '--tags',
    '--abbrev=0',
    '--match',
    'v*',
    revision,
  ) ||
  latestTagByDate(checkout, revision);

export function deriveReleaseState(checkout, revision) {
  const release = releaseAt(checkout, revision);
  const app = appAt(checkout, revision);
  if (release) {
    const packageVersion = JSON.parse(
      sourceText(checkout, revision, 'package.json'),
    ).version;
    if (packageVersion !== version(release))
      throw new Error(
        `Tag ${release} points at ${revision}, but package.json says ${packageVersion}`,
      );
    if (app.version !== version(release))
      throw new Error(
        `Tag ${release} points at ${revision}, but ${APP_SOURCE} says ${app.version}`,
      );
  }
  const upgradeFrom = release
    ? latestTagBefore(checkout, `${revision}^`)
    : latestTagBefore(checkout, revision);
  if (!upgradeFrom) throw new Error(`No published v* tag before ${revision}`);
  const published = version(release ?? upgradeFrom);
  const contracts = release
    ? []
    : git(checkout, 'ls-tree', '-r', '--name-only', revision, 'docs/releases/')
        .split('\n')
        .map((path) => path.match(CONTRACT)?.[1])
        .filter((candidate) => candidate && compare(candidate, published) > 0)
        .sort(compare);
  const superseded = contracts.filter((candidate) =>
    SUPERSEDED.test(
      sourceText(checkout, revision, `docs/releases/${candidate}-contract.md`),
    ),
  );
  const upcoming =
    contracts.find((candidate) => !superseded.includes(candidate)) ?? null;
  if (!release && !contracts.length)
    throw new Error(
      `No docs/releases/<version>-contract.md after ${published} at ${revision}`,
    );
  return {
    schemaVersion: 1,
    revision,
    stage: release ? 'published' : 'candidate',
    published,
    publishedUrl: RELEASES + (release ?? upgradeFrom),
    upcoming,
    superseded,
    upgradeFrom: version(upgradeFrom),
    upgradeFromUrl: RELEASES + upgradeFrom,
    schema: {
      source: SCHEMA_SOURCE,
      from: schemaAt(checkout, preferredRef(checkout, upgradeFrom)),
      to: schemaAt(checkout, revision),
    },
    app,
  };
}

export function staleReleaseText(state, plain) {
  const stale = [];
  const forbid = (patterns, reason) => {
    for (const pattern of patterns)
      if (plain.includes(pattern)) stale.push(`${reason}: «${pattern}»`);
  };
  for (const v of state.superseded)
    forbid(
      [
        `Verso la ${v}`,
        `Towards ${v}`,
        `Novità ${v}`,
        `Sto chiudendo la ${v}`,
        `Sto preparando la ${v}`,
        `I am preparing ${v}`,
        `I’m finishing ${v}`,
      ],
      `${v} no longer ships on its own`,
    );
  if (state.stage === 'candidate') {
    const next = state.upcoming;
    if (next)
      forbid(
        [
          `La ${next} è pubblicata`,
          `${next} è disponibile`,
          `Version ${next} is available`,
          `Version ${next} is published`,
        ],
        `${next} is not tagged yet`,
      );
  } else {
    const v = state.published;
    forbid(
      [
        `Verso la ${v}`,
        `Towards ${v}`,
        `Sto preparando la ${v}`,
        `I am preparing ${v}`,
        `in arrivo con la ${v}`,
        `planned for ${v}`,
        `${v} è in preparazione`,
        `${v} is in preparation`,
        'L’interfaccia grafica non è stata aperta',
        'The graphical interface was not opened',
      ],
      `${v} is tagged: rewrite from the release note`,
    );
  }
  const { from, to } = state.schema;
  const { version: appVersion, build } = state.app;
  for (const [lead, expected, source] of [
    [
      'aggiorna lo schema da ',
      `aggiorna lo schema da ${from} a ${to}`,
      state.schema.source,
    ],
    [
      'updates the schema from ',
      `updates the schema from ${from} to ${to}`,
      state.schema.source,
    ],
    [
      'installa l’app ',
      `installa l’app ${appVersion} (build ${build})`,
      state.app.source,
    ],
    [
      'install the app ',
      `install the app ${appVersion} (build ${build})`,
      state.app.source,
    ],
  ]) {
    const value = expected.slice(lead.length);
    if (
      plain
        .split(lead)
        .slice(1)
        .some(
          (part) =>
            !part.startsWith(value) || /[0-9]/u.test(part.charAt(value.length)),
        )
    )
      stale.push(`Text differs from ${source}: expected «${expected}»`);
  }
  return stale;
}
