// Toda la configuración sale de variables de entorno (ver `.env.example`).

const DEFAULT_PORT = 3000;
const DEFAULT_CORS_ORIGIN = 'http://localhost:5173';

/**
 * Convierte `CORS_ORIGIN` en una lista de orígenes: acepta uno o varios separados por coma,
 * quita espacios y barras finales (un origen nunca termina en `/`) y descarta los vacíos.
 * @param {string | undefined} value
 * @returns {string[]}
 */
export function parseOrigins(value) {
  return String(value ?? '')
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);
}

// Producción: `NODE_ENV=production` o ejecución en Vercel (que define `VERCEL=1`).
// En local, en los tests (Vitest usa `NODE_ENV=test`) y en E2E no se cumple ninguna de las dos.
export function isProduction(source) {
  return source.NODE_ENV === 'production' || source.VERCEL === '1';
}

/**
 * Lee y valida la configuración. En producción falla si faltan variables obligatorias,
 * nombrando solo las que faltan y nunca sus valores.
 * @param {Record<string, string | undefined>} source
 */
export function loadEnv(source = process.env) {
  const mongoUri = (source.MONGODB_URI ?? '').trim();
  const corsOrigins = parseOrigins(source.CORS_ORIGIN);

  if (isProduction(source)) {
    const missing = [];
    if (!mongoUri) missing.push('MONGODB_URI');
    if (corsOrigins.length === 0) missing.push('CORS_ORIGIN');

    if (missing.length > 0) {
      throw new Error(
        `Faltan variables de entorno obligatorias en producción: ${missing.join(', ')}. ` +
          'Configuralas en el proyecto de Vercel (Settings → Environment Variables).',
      );
    }
  }

  return {
    PORT: Number(source.PORT) || DEFAULT_PORT,
    MONGODB_URI: mongoUri || undefined,
    // Fuera de producción, sin `CORS_ORIGIN` se mantiene el origen del frontend local.
    CORS_ORIGINS: corsOrigins.length > 0 ? corsOrigins : [DEFAULT_CORS_ORIGIN],
  };
}

export const env = loadEnv();
