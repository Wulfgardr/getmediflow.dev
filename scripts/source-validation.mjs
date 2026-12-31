import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';

export const normalise = (text) => text.replace(/\s+/g, ' ').trim();
export function sourceGit(checkout, ...args) {
  return execFileSync('git', ['-C', checkout, ...args], {
    encoding: 'utf8',
    maxBuffer: 32 * 1024 * 1024,
  });
}
export function sourceText(checkout, revision, path) {
  return sourceGit(checkout, 'show', `${revision}:${path}`);
}
export function validateAtlas(data, checkout) {
  assert.match(data.revision, /^[a-f0-9]{40}$/, 'Atlas must pin a full SHA');
  const entries = sourceGit(
    checkout,
    'ls-tree',
    '-r',
    '--full-tree',
    data.revision,
  )
    .trim()
    .split('\n');
  const paths = new Set(
    entries
      .filter((line) => !line.startsWith('120000 '))
      .map((line) => line.split('\t')[1]),
  );
  const references = [];
  const visit = (value) => {
    if (Array.isArray(value)) value.forEach(visit);
    else if (value && typeof value === 'object') {
      if ('path' in value) references.push(value);
      if ('paths' in value)
        value.paths.forEach((path) => references.push({ path }));
      Object.values(value).forEach(visit);
    }
  };
  visit(data);
  for (const reference of references) {
    const path = reference.path;
    assert.ok(
      typeof path === 'string' &&
        !path.startsWith('/') &&
        !path.split('/').includes('..'),
      `Invalid source path: ${path}`,
    );
    assert.ok(
      path.endsWith('/')
        ? [...paths].some((file) => file.startsWith(path))
        : paths.has(path),
      `Missing pinned source: ${path}`,
    );
    if (reference.url)
      assert.equal(
        reference.url,
        `${data.repository}/${path.endsWith('/') ? 'tree' : 'blob'}/${data.revision}/${path.replace(/\/$/, '')}${reference.lines ? `#L${reference.lines[0]}-L${reference.lines[1]}` : ''}`,
        `Source URL must pin revision: ${path}`,
      );
  }
  const ids = new Set(data.structures.map((node) => node.id));
  assert.equal(ids.size, data.structures.length, 'Duplicate structure IDs');
  const conditions = { it: new Set(), en: new Set() };
  for (const node of data.structures) {
    for (const locale of ['it', 'en']) {
      const text = normalise(
        node.conditions.map((item) => item.text[locale]).join(' '),
      );
      assert.ok(
        !conditions[locale].has(text),
        `Duplicate condition: ${node.id}: ${locale}`,
      );
      conditions[locale].add(text);
    }
    assert.ok(
      node.sources.length && node.steps.length && node.conditions.length,
      `Incomplete structure: ${node.id}`,
    );
    for (const condition of node.conditions) {
      assert.ok(condition.quote.trim(), `Empty condition quote: ${node.id}`);
      const text = sourceText(checkout, data.revision, condition.source.path);
      assert.ok(
        normalise(text).includes(normalise(condition.quote)),
        `Stale condition source: ${node.id}: ${condition.source.path}`,
      );
    }
  }
  for (const node of data.structures)
    assert.ok(
      ['main', 'trial', 'off'].includes(node.state),
      `Unknown state: ${node.id}`,
    );
  for (const flow of data.flows)
    for (const { node, ink, source } of flow.nodes) {
      assert.ok(ids.has(node), `Unknown flow node: ${node}`);
      assert.ok(
        ['proposal', 'draft', 'recorded'].includes(ink),
        `Unknown ink: ${flow.id}: ${node}`,
      );
      const excerpt = sourceText(checkout, data.revision, source.path)
        .split('\n')
        .slice(source.lines[0] - 1, source.lines[1])
        .join('\n');
      assert.deepEqual(
        source.fragment,
        excerpt.split('\n'),
        `Code excerpt differs from ${source.path}:${source.lines[0]}`,
      );
      assert.ok(
        normalise(excerpt).includes(normalise(source.proof)),
        `Stale flow source: ${flow.id}: ${source.path}`,
      );
    }
  return references.length;
}
