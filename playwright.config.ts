import { defineConfig } from '@playwright/test';

const baseURL = 'http://127.0.0.1:4386';

export default defineConfig({
  testDir: './e2e',
  use: { baseURL },
  webServer: {
    command: 'npm start',
    env: { HOST: '127.0.0.1', PORT: '4386' },
    url: baseURL,
  },
});
