import { defineConfig } from '@playwright/test';

const PORT = process.env.E2E_PORT || '4500';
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
  retries: 1,
  use: { baseURL: `http://localhost:${PORT}`, screenshot: 'only-on-failure', headless: true },
  webServer: {
    command: `npx ng serve --port ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
    timeout: 300_000,
    cwd: '..',
  },
  projects: [vp('1920x1080', 1920, 1080), vp('1366x768', 1366, 768), vp('1280x720', 1280, 720)],
});
