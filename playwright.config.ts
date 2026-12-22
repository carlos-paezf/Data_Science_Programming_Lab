import { defineConfig, devices } from '@playwright/test';

const puerto = Number(process.env.E2E_PORT ?? 4417);

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: true,
  retries: 0,
  workers: 8,
  timeout: 30_000,
  expect: { timeout: 4_000 },
  reporter: [['list']],
  outputDir: 'test-results',
  use: {
    ...devices['Desktop Chrome'],
    viewport: { width: 1280, height: 720 },
    baseURL: `http://127.0.0.1:${puerto}/`,
    locale: 'es-CO',
    actionTimeout: 4_000,
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'node e2e/servidor.mjs',
    url: `http://127.0.0.1:${puerto}/cursos/dsp/`,
    reuseExistingServer: false,
    env: { E2E_PORT: String(puerto) },
    timeout: 20_000,
  },
});
