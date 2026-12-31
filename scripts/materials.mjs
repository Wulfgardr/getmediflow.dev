import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

export const materialNames = [
  'sfondo',
  'pannello',
  'pannello-bordo',
  'isola',
  'isola-bordo',
  'vassoio',
  'vassoio-bordo',
  'vassoio-luce',
  'vassoio-ombra',
  'isola-in',
  'riga',
  'ink',
  'ink-2',
  'ink-3',
  'accento',
  'su-accento',
  'accento-tenue',
  'cambio',
  'cambio-bordo',
  'avviso',
  'avviso-tenue',
  'allarme',
  'allarme-tenue',
  'ok',
  'ok-tenue',
  'vetro',
  'vetro-bordo',
];

export const productTokens = {
  vassoio: ['record-tray'],
  'isola-in': ['record-island'],
  cambio: ['record-change'],
  'cambio-bordo': ['record-change-rule'],
  pannello: ['record-panel', 'surface-focal'],
  sfondo: ['record-canvas', 'surface-canvas'],
  ink: ['record-ink', 'ink-primary'],
  accento: ['record-accent', 'accent-minerale'],
};
export const recordTokens = ['vassoio', 'isola-in', 'cambio', 'cambio-bordo'];
export const surfaceTokens = ['pannello', 'sfondo', 'ink', 'accento'];
export const recordWiring = [
  '--lume-surface-focal: var(--lume-record-panel)',
  '--lume-ink: var(--lume-record-ink)',
  '--lume-accent: var(--lume-record-accent)',
  'background: var(--lume-record-canvas)',
];

export function recordContext(workspaceCss) {
  const shell = ".workspace[data-unified-shell='true']";
  const matches = [
    ...workspaceCss.matchAll(
      /(?:^|\n)\s*\.workspace\[data-unified-shell='true'\]\s*\{([^{}]*)\}/g,
    ),
  ];
  if (matches.length) {
    const canvas = matches.find((block) =>
      block[1].includes(recordWiring.at(-1)),
    );
    const media =
      canvas &&
      workspaceCss
        .slice(0, canvas.index)
        .match(/@media\s*\(min-width:\s*(\d+)px\)\s*\{\s*$/);
    const blocks = matches.map((block) => block[1]);
    const missing = recordWiring.filter(
      (line) => !blocks.some((block) => block.includes(line)),
    );
    return {
      wired: missing.length === 0,
      missing,
      minWidth: media ? Number(media[1]) : null,
      selector: shell,
    };
  }
  const selector = ".workspace[data-patient-record='true']";
  const start = workspaceCss.indexOf(selector + ' {');
  if (start < 0)
    return { wired: false, missing: recordWiring, minWidth: null, selector };
  const block = workspaceCss.slice(start, workspaceCss.indexOf('}', start));
  const before = workspaceCss.slice(0, start);
  const media = [...before.matchAll(/@media \(min-width: (\d+)px\)/g)].at(
    -1,
  )?.[1];
  const missing = recordWiring.filter((line) => !block.includes(line));
  return {
    wired: missing.length === 0,
    missing,
    minWidth: media ? Number(media) : null,
    selector,
  };
}

export function conceptMaterials(html) {
  const giornoStart = html.indexOf(':root{');
  const grafiteStart = html.indexOf(':root[data-tema="grafite"]{');
  const blocks = {
    giorno: html.slice(giornoStart, grafiteStart),
    grafite: html.slice(grafiteStart, html.indexOf('}', grafiteStart)),
  };
  return Object.fromEntries(
    Object.entries(blocks).map(([theme, block]) => [
      theme,
      Object.fromEntries(
        materialNames.map((name) => {
          const value = block.match(new RegExp(`--${name}:([^;]+);`))?.[1];
          if (!value) throw new Error(`Manca --${name} in ${theme}`);
          return [name, value.trim()];
        }),
      ),
    ]),
  );
}

export function materialsCss(materials) {
  const block = (theme) =>
    materialNames
      .map((name) => `  --sim-${name}: ${materials[theme][name]};`)
      .join('\n');
  return `.simulation-device {\n${block('giorno')}\n}\n.site[data-theme='dark'] .simulation-device {\n${block('grafite')}\n}\n@media (prefers-color-scheme: dark) {\n  .site[data-theme='system'] .simulation-device {\n${block('grafite').replaceAll('\n  ', '\n    ').replace(/^  /, '    ')}\n  }\n}\n`;
}

export function productMaterials(css) {
  const read = (theme, token) =>
    css.match(new RegExp(`--lume-${theme}-${token}:\\s*([^;]+);`))?.[1].trim();
  const sources = {};
  const values = Object.fromEntries(
    ['giorno', 'grafite'].map((theme) => [
      theme,
      Object.fromEntries(
        Object.entries(productTokens).map(([name, tokens]) => {
          const token = tokens.find((candidate) => read(theme, candidate));
          sources[name] = token ?? null;
          return [name, token ? read(theme, token) : null];
        }),
      ),
    ]),
  );
  return { ...values, sources };
}

export function compareMaterials(materials, other, names) {
  return ['giorno', 'grafite'].flatMap((theme) =>
    names
      .filter(
        (name) =>
          String(materials[theme][name]).toLowerCase() !==
          String(other[theme][name]).toLowerCase(),
      )
      .map(
        (name) =>
          `${theme} --${name}: ${materials[theme][name]} ≠ ${other[theme][name]}`,
      ),
  );
}

if (
  process.argv[1] &&
  import.meta.url.endsWith(process.argv[1].split('/').pop())
) {
  const concept = process.argv
    .find((value) => value.startsWith('--concept='))
    ?.slice(10);
  if (!concept)
    throw new Error(
      'Uso: node scripts/materials.mjs --concept=<concept-v2.html> [--write]',
    );
  const html = readFileSync(concept, 'utf8');
  const sha256 = createHash('sha256').update(html).digest('hex');
  const materials = {
    source: 'mf-concept-morbido/concept-v2.html',
    sha256,
    ...conceptMaterials(html),
  };
  const target = new URL('../app/simulation-materials.json', import.meta.url);
  if (process.argv.includes('--write')) {
    writeFileSync(target, JSON.stringify(materials, null, 2) + '\n');
    writeFileSync(
      new URL('../app/simulation-tokens.css', import.meta.url),
      materialsCss(materials),
    );
    console.log(`Materiali v2 scritti da ${concept} (${sha256.slice(0, 12)})`);
  } else {
    const current = JSON.parse(readFileSync(target, 'utf8'));
    const errors = [
      ...(current.sha256 === sha256
        ? []
        : [
            `concept ${sha256.slice(0, 12)} ≠ registrato ${current.sha256.slice(0, 12)}`,
          ]),
      ...compareMaterials(current, materials, materialNames),
    ];
    console.log(JSON.stringify({ concept, sha256, errors }, null, 2));
    process.exitCode = errors.length ? 1 : 0;
  }
}
