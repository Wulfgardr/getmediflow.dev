import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import type { NextConfig } from 'next';

function buildId() {
  const files = [
    'next.config.ts',
    'vite.config.ts',
    'package.json',
    'package-lock.json',
    'tsconfig.json',
  ];
  for (const dir of ['app', 'public']) {
    for (const item of readdirSync(dir, {
      recursive: true,
      encoding: 'utf8',
    })) {
      const name = dir + '/' + item;
      if (statSync(name).isFile()) files.push(name);
    }
  }
  const sha = createHash('sha256');
  for (const name of files.sort())
    sha.update(name).update('\0').update(readFileSync(name)).update('\0');
  return sha.digest('hex').slice(0, 24);
}
const nextConfig: NextConfig = {
  output: 'export',
  generateBuildId: buildId,
  experimental: { globalNotFound: true },
};
export default nextConfig;
