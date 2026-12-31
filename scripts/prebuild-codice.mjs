import { execFileSync } from 'node:child_process';

const checkout = process.env.MEDIFLOW_SOURCE_CHECKOUT;
if (checkout)
  execFileSync(
    process.execPath,
    ['scripts/sync-codice.mjs', checkout, 'origin/main'],
    { stdio: 'inherit' },
  );
