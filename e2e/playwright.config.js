import path from 'node:path';
import { defineConfig, devices } from '@playwright/test';
import { API_URL, BACKEND_PORT, BACKEND_URL, E2E_MONGODB_URI, FRONTEND_PORT, FRONTEND_URL } from './support/e2eEnv.js';

const rootDir = path.resolve(import.meta.dirname, '..');

export default defineConfig({
  testDir: '.',
  testMatch: '**/*.spec.js',
  outputDir: './test-results',

  // Los tests comparten la base e2e y la vacían antes de cada uno: se ejecutan de a uno.
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: 0,

  reporter: [['list'], ['html', { outputFolder: './playwright-report', open: 'never' }]],

  use: {
    baseURL: FRONTEND_URL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },

  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],

  // Playwright levanta backend y frontend con puertos propios y los cierra al terminar.
  // `reuseExistingServer: false` hace fallar la ejecución si el puerto está ocupado,
  // en lugar de reutilizar un servidor que podría estar conectado a otra base.
  webServer: [
    {
      command: 'npm start',
      cwd: path.join(rootDir, 'backend'),
      url: `${BACKEND_URL}/api/health`,
      reuseExistingServer: false,
      timeout: 60_000,
      stdout: 'ignore',
      stderr: 'pipe',
      env: {
        PORT: String(BACKEND_PORT),
        // dotenv no pisa variables ya definidas: backend/.env no puede reemplazar esta URI.
        MONGODB_URI: E2E_MONGODB_URI,
        CORS_ORIGIN: FRONTEND_URL,
        DOTENV_OVERRIDE: 'false',
      },
    },
    {
      command: `npm run dev -- --port ${FRONTEND_PORT} --strictPort`,
      cwd: path.join(rootDir, 'frontend'),
      url: FRONTEND_URL,
      reuseExistingServer: false,
      timeout: 60_000,
      stdout: 'ignore',
      stderr: 'pipe',
      env: {
        // Las variables del proceso tienen prioridad sobre frontend/.env en Vite.
        VITE_API_URL: API_URL,
      },
    },
  ],
});
