import { sourceGit } from './source-validation.mjs';

export const poses = {
  'chiuso-scheda': ['outerScreen', 'patient-record', 0],
  'aperto-scheda': ['innerScreen', 'patient-record', 180],
  'chiuso-terapie': ['outerTherapies', 'patient-therapies', 0],
  'aperto-terapie': ['innerTherapies', 'patient-therapies', 180],
};

const shared = 'native/MediFlowMac/Sources/MediFlowAppleShared/';
const interfacePaths = [
  'native/MediFlowAppleApp/Sources',
  ...[
    'AppleAppearanceStore.swift',
    'AppleFoundationViews.swift',
    'AppleFoundation/AppleFoundationDemoMode.swift',
    'AppleFoundation/CachedPatient*',
    'AppleFoundation/Clinical*',
    'AppleFoundation/MobileChart*',
    'AppleFoundation/MobilePatient*',
    'AppleFoundation/MobilePairedStatusView.swift',
    'AppleFoundation/PairedPatient*',
    'AppleFoundation/Patient*',
    'Clinical*',
    'Lume*',
    'Resources/Fonts',
    'VetroClinico.swift',
  ].map((file) => shared + file),
];

export function checkDuo(receipt, checkout, revision) {
  const errors = [];
  const source = receipt.duoSourceCommit;
  if (!/^[a-f0-9]{40}$/.test(source)) return ['Missing Duo source revision'];
  if (
    sourceGit(
      checkout,
      'diff',
      '--name-only',
      source,
      revision,
      '--',
      ...interfacePaths,
    ).trim()
  )
    errors.push(
      'Duo interface changed since the capture. Check both displays against the pinned revision.',
    );
  const seen = new Map();
  for (const [pose, [, view, angle]] of Object.entries(poses)) {
    const digests = new Set();
    let found = 0;
    for (const theme of ['light', 'dark']) {
      const file = `duo-${pose}-${theme}.webp`;
      const asset = receipt.assets.find((item) => item.file === file);
      if (
        !asset ||
        asset.angleDegrees !== angle ||
        asset.display !== (angle === 180 ? 3 : 1) ||
        !/^[a-f0-9]{64}$/.test(asset.sha256) ||
        !/^iPhone Duo, iOS .+, Xcode .+/.test(asset.surface) ||
        asset.view !== view ||
        asset.seed !== 'MEDIFLOW_APPLE_DEMO' ||
        !/^[a-f0-9]{64}$/.test(asset.sourceSha256) ||
        !(angle === 180
          ? asset.width > asset.height
          : asset.height > asset.width)
      ) {
        errors.push('Wrong or missing Duo capture: ' + file);
        continue;
      }
      const previous = seen.get(asset.sha256);
      if (previous && previous !== pose)
        errors.push('Duo views must be distinct: ' + previous + ' and ' + pose);
      seen.set(asset.sha256, pose);
      digests.add(asset.sha256);
      found++;
    }
    if (found === 2 && digests.size === 1)
      errors.push('Duo themes must be distinct: ' + pose);
  }
  return errors;
}
