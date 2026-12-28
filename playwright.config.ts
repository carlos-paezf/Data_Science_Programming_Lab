import { defineConfig, devices } from '@playwright/test';

const puerto = Number(process.env.E2E_PORT ?? 4417);
// E2E_SERVIDOR: servidor de otra compilación (p. ej. la anterior, para reproducir una incidencia).
const servidor = process.env.E2E_SERVIDOR;

export default defineConfig({
  testDir: 'e2e',
  // El banco (otro catálogo) se compila fuera de dist/ antes de las pruebas.
  globalSetup: servidor ? undefined : './e2e/banco/compilar.ts',
  fullyParallel: true,
  forbidOnly: true,
  retries: 0,
  // Con 8, un equipo de 12 hilos se satura y los recorridos largos agotan el plazo.
  workers: 5,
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
    command: `node "${servidor ?? 'e2e/servidor.mjs'}"`,
    url: `http://127.0.0.1:${puerto}/cursos/dsp/`,
    reuseExistingServer: false,
    env: { E2E_PORT: String(puerto) },
    timeout: 20_000,
  },
});
