import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, unlinkSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { checkDuo, poses } from './duo.mjs';

const [directory, checkout, revision, date, surface] = process.argv.slice(2);
assert.ok(
  directory && checkout && revision && date && surface,
  'Usage: node scripts/install-duo.mjs <screenshots> <checkout> <commit> <YYYY-MM-DD> <simulator and build>',
);
assert.match(surface, /^iPhone Duo, iOS .+, Xcode .+/);
assert.match(date, /^\d{4}-\d{2}-\d{2}$/);
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');
const out = 'public/discesa';
const path = join(out, 'provenance.json');
const receipt = JSON.parse(readFileSync(path, 'utf8'));
const previous = receipt.assets.filter((a) => a.file.startsWith('duo-'));
const manifest = join(directory, 'manifest.json');
const attachments = existsSync(manifest)
  ? JSON.parse(readFileSync(manifest, 'utf8')).flatMap(
      (test) => test.attachments,
    )
  : null;
function imageFile(name) {
  if (!attachments) return join(directory, name + '.png');
  const matches = attachments.filter(
    (item) =>
      !item.isAssociatedWithFailure &&
      item.suggestedHumanReadableName.startsWith(name + '_'),
  );
  assert.equal(matches.length, 1, 'Expected one Xcode screenshot for ' + name);
  const file = matches[0].exportedFileName;
  assert.match(file, /^[a-f0-9-]+\.png$/i);
  return join(directory, file);
}
const generated = [];
for (const [pose, [, view, angleDegrees]] of Object.entries(poses)) {
  for (const theme of ['dark', 'light']) {
    const name = pose + '-' + theme;
    const png = readFileSync(imageFile(name));
    const image = sharp(png);
    const { format, autoOrient } = await image.metadata();
    assert.equal(format, 'png');
    assert.equal(autoOrient.width > autoOrient.height, angleDegrees === 180);
    const { data, info } = await image
      .autoOrient()
      .resize({ width: Math.round(autoOrient.width / 2) })
      .webp({ quality: 94, effort: 6 })
      .toBuffer({ resolveWithObject: true });
    generated.push({
      data,
      asset: {
        file: 'duo-' + name + '.webp',
        sourceSha256: sha(png),
        sha256: sha(data),
        surface,
        seed: 'MEDIFLOW_APPLE_DEMO',
        view,
        width: info.width,
        height: info.height,
        angleDegrees,
        display: angleDegrees === 180 ? 3 : 1,
      },
    });
  }
}
receipt.duoSourceCommit = revision;
receipt.duoCapturedOn = date;
receipt.assets = [
  ...generated.map((item) => item.asset),
  ...receipt.assets.filter((a) => !a.file.startsWith('duo-')),
].sort((a, b) => a.file.localeCompare(b.file));
assert.deepEqual(checkDuo(receipt, checkout, receipt.sourceCommit), []);
for (const { data, asset } of generated)
  writeFileSync(join(out, asset.file), data);
writeFileSync(path, JSON.stringify(receipt, null, 2) + '\n');
for (const { file } of previous)
  if (
    /^duo-[a-z-]+\.webp$/.test(file) &&
    !receipt.assets.some((a) => a.file === file)
  )
    unlinkSync(join(out, file));
console.log(
  generated.map(({ asset }) => [asset.file, asset.width, asset.height]),
);
