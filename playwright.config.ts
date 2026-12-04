import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: false,
  workers: 1,
  timeout: 45000,
  use: { baseURL: 'http://127.0.0.1:5183', browserName: 'chromium', trace: 'retain-on-failure' },
  webServer: [
    {
      command: 'node --import tsx tests/fixtures/ai-provider.ts',
      url: 'http://127.0.0.1:8181/health',
      env: { APP_ENV: 'test' },
      reuseExistingServer: false,
    },
    {
      command: 'npm run start:api',
      env: {
        PORT: '3101',
        APP_ENV: 'test',
        FIREBASE_PROJECT_ID: 'demo-competencyprep',
        AI_CREDENTIAL_ENCRYPTION_KEY: Buffer.alloc(32, 7).toString('base64'),
        WEB_ORIGIN: 'http://127.0.0.1:5183',
        AI_CUSTOM_PROVIDERS: JSON.stringify([
          {
            id: 'qa-provider',
            label: 'Local test provider',
            protocol: 'openai-chat',
            baseUrl: 'http://127.0.0.1:8181/v1',
          },
        ]),
      },
      url: 'http://127.0.0.1:3101/api/v1/health',
      reuseExistingServer: false,
      timeout: 30000,
    },
    {
      command: 'npm run dev -w @competencyprep/web -- --port 5183 --bypass-lock',
      env: {
        API_PROXY_TARGET: 'http://127.0.0.1:3101',
        VITE_USE_EMULATORS: 'true',
        VITE_AUTH_EMULATOR_PORT: new URL(
          `http://${process.env.FIREBASE_AUTH_EMULATOR_HOST ?? '127.0.0.1:9099'}`,
        ).port,
      },
      url: 'http://127.0.0.1:5183',
      reuseExistingServer: false,
      timeout: 30000,
    },
  ],
});
