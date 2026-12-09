import { defineConfig } from '@playwright/test';

const port = 3000;
const production = process.env.TEST_PRODUCTION_BUILD === '1';
const liveURL = process.env.ROOM_TEST_URL;
const baseURL = liveURL ?? `http://localhost:${port}/${production ? 'game-office-room/' : ''}`;
const server = production ? 'preview' : 'dev';

export default defineConfig({
  testDir: './tests/browser',
  workers: 1,
  timeout: 60_000,
  use: {
    baseURL,
    launchOptions: {
      executablePath: process.env.CHROMIUM_PATH,
      args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
    },
  },
  webServer: liveURL ? undefined : {
    command: `npm run ${server} -- --port ${port} --strictPort`,
    url: baseURL,
    reuseExistingServer: !production && !process.env.CI,
  },
});
