// Fixtures compartidos por los tests e2e.
// - `db` (por worker): conexión a la base e2e, abierta una sola vez y después de que el backend
//   informe que está conectado a MongoDB.
// - `cleanDb` (automático, por test): vacía la colección de pedidos antes de cada test.
import { test as base, expect } from '@playwright/test';
import { connectE2eDb } from './support/db.js';
import { API_URL } from './support/e2eEnv.js';

const HEALTH_TIMEOUT_MS = 20_000;
const HEALTH_INTERVAL_MS = 250;

// El backend responde /api/health antes de terminar de conectarse a MongoDB:
// se espera a `db: "connected"` para no empezar los tests con la base desconectada.
async function waitForBackendDb() {
  const deadline = Date.now() + HEALTH_TIMEOUT_MS;

  while (Date.now() < deadline) {
    try {
      const response = await fetch(`${API_URL}/health`);
      const body = await response.json();
      if (body?.data?.db === 'connected') return;
    } catch {
      // El backend todavía no responde: se reintenta.
    }
    await new Promise((resolve) => setTimeout(resolve, HEALTH_INTERVAL_MS));
  }

  throw new Error('El backend e2e no se conectó a MongoDB. Revisá que MongoDB esté corriendo y E2E_MONGODB_URI.');
}

export const test = base.extend({
  db: [
    async ({}, use) => {
      await waitForBackendDb();
      const db = await connectE2eDb();
      await use(db);
      await db.close();
    },
    { scope: 'worker' },
  ],

  cleanDb: [
    async ({ db }, use) => {
      await db.clearOrders();
      await use();
    },
    { auto: true },
  ],
});

export { expect };
