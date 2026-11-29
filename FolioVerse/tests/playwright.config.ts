import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { defineConfig } from '@playwright/test';

// Failures near a recovery screen must not attach a page snapshot.
process.env.PLAYWRIGHT_NO_COPY_PROMPT = '1';

const systemChromium = process.env.CHROMIUM_PATH ?? (
  existsSync('/usr/bin/chromium') && spawnSync('/usr/bin/chromium', ['--version'], { encoding: 'utf8' }).status === 0 ? '/usr/bin/chromium' : undefined
);

export default defineConfig({
  testDir: '.',
  testMatch: '**/*.spec.ts',
  outputDir: '../test-results',
  fullyParallel: false,
  workers: 1,
  timeout: 90_000,
  reporter: 'list',
  use: {
    browserName: 'chromium',
    launchOptions: { executablePath: systemChromium },
    screenshot: 'off',
    trace: 'off',
    video: 'off',
  },
});
