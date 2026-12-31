import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  structures,
  flows,
  guide,
  descriptions,
  puntoInchiostro,
} from './atlas-content.mjs';
import { sourceText, validateAtlas } from './source-validation.mjs';

export function buildRepoMap(checkout, ref) {
  const git = (...args) =>
    execFileSync('git', ['-C', checkout, ...args], {
      encoding: 'utf8',
      maxBuffer: 32 * 1024 * 1024,
    }).trim();
  const revision = git('rev-parse', '--verify', `${ref}^{commit}`);
  const files = git('ls-tree', '-r', '--name-only', revision).split('\n');
  const repository = 'https://github.com/Wulfgardr/mediflow';
  const link = (path) => ({
    path,
    url: `${repository}/${path.endsWith('/') ? 'tree' : 'blob'}/${revision}/${path.replace(/\/$/, '')}`,
  });
  const currentAdr = `docs/adr/${puntoInchiostro.current}.md`;
  const previousAdr = `docs/adr/${puntoInchiostro.previous}.md`;
  const previousPuntoInchiostro =
    !files.includes(currentAdr) && files.includes(previousAdr);
  const sourcedStructures = structures.map((node) => ({
    ...node,
    adrs: node.adrs.map((prefix) =>
      previousPuntoInchiostro && prefix === puntoInchiostro.current
        ? puntoInchiostro.previous
        : prefix,
    ),
    steps: node.steps.map((step) => ({
      ...step,
      path:
        previousPuntoInchiostro && step.path === currentAdr
          ? previousAdr
          : step.path,
    })),
  }));
  const data = {
    schemaVersion: 3,
    repository,
    revision,
    revisionDate: git('show', '-s', '--format=%cI', revision),
    descriptions,
    structures: sourcedStructures.map((node) => ({
      ...node,
      sources: node.paths.map(link),
      documents: node.docs.map(link),
      decisions: node.adrs.flatMap((prefix) => {
        const matches = files.filter(
          (path) =>
            path.startsWith(`docs/adr/${prefix}`) && path.endsWith('.md'),
        );
        if (!matches.length)
          throw new Error(`Missing ADR ${prefix} at ${revision}`);
        return matches.map(link);
      }),
      conditions: node.conditions.map((item) => ({
        ...item,
        source: link(item.source),
      })),
      steps: node.steps.map((item) => ({ ...item, source: link(item.path) })),
      fileCount: files.filter((path) =>
        node.paths.some((source) =>
          source.endsWith('/') ? path.startsWith(source) : source === path,
        ),
      ).length,
    })),
    flows: flows.map((flow) => ({
      ...flow,
      nodes: flow.nodes.map((node) => ({
        ...node,
        source: {
          ...node.source,
          fragment: sourceText(checkout, revision, node.source.path)
            .split('\n')
            .slice(node.source.lines[0] - 1, node.source.lines[1]),
          url: `${link(node.source.path).url}#L${node.source.lines[0]}-L${node.source.lines[1]}`,
        },
      })),
    })),
    guide: guide.map(link),
  };
  validateAtlas(data, checkout);
  return data;
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  if (!process.argv[2])
    throw new Error(
      'Usage: node scripts/build-repo-map.mjs <checkout> <tag-or-sha>',
    );
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const data = buildRepoMap(
    resolve(process.argv[2]),
    process.argv[3] ?? 'HEAD',
  );
  mkdirSync(resolve(root, 'public/mappa'), { recursive: true });
  writeFileSync(
    resolve(root, 'public/mappa/atlas.json'),
    JSON.stringify(data, null, 2) + '\n',
  );
  console.log(
    `Atlas ${data.revision}: ${data.structures.length} structures; all paths and source quotations verified.`,
  );
}
