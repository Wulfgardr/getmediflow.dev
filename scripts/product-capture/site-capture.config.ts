import { defineConfig } from '@playwright/test';
import {
  secureBrowserUse,
  browserChannelUse,
} from '../e2e/fixtures/secure-browser';

export default defineConfig({
  testDir: '.',
  testMatch: 'site-capture.spec.ts',
  workers: 1,
  retries: 0,
  timeout: 180_000,
  expect: { timeout: 20_000 },
  outputDir: `${process.env.SITE_CAPTURE_OUTPUT}/playwright`,
  reporter: [['list']],
  use: {
    ...secureBrowserUse,
    ...browserChannelUse,
    baseURL: process.env.E2E_BASE_URL,
    locale: 'it-IT',
    timezoneId: 'Europe/Rome',
    deviceScaleFactor: 2,
  },
  projects: ['giorno', 'grafite'].flatMap((theme) =>
    [
      [1440, 900],
      [390, 844],
    ].map(([width, height]) => ({
      name: `${theme}-${width}`,
      use: {
        viewport: { width, height },
        colorScheme:
          theme === 'giorno' ? ('light' as const) : ('dark' as const),
      },
    })),
  ),
});
