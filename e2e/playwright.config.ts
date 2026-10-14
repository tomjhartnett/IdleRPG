import { defineConfig } from '@playwright/test';

const vp = (name: string, width: number, height: number) => ({
  name,
  use: { viewport: { width, height }, channel: 'chrome' as const, headless: true },
});

export default defineConfig({
  testDir: '.',
  testMatch: /.*\.spec\.ts/,
  outputDir: 'test-results',
  reporter: [['list'], ['html', { outputFolder: 'report', open: 'never' }]],
  timeout: 120_000,
  workers: 1,
  retries: 0,
  use: { baseURL: 'http://localhost:4500', screenshot: 'only-on-failure', headless: true },
  webServer: {
    command: 'npx ng serve --port 4500',
    url: 'http://localhost:4500',
    reuseExistingServer: false,
    timeout: 300_000,
    cwd: '..',
  },
  projects: [vp('1920x1080', 1920, 1080), vp('1366x768', 1366, 768), vp('1280x720', 1280, 720)],
});
