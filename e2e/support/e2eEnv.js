// Configuración del entorno e2e: base de datos y puertos propios, separados de los de desarrollo.

const DEFAULT_E2E_MONGODB_URI = 'mongodb://127.0.0.1:27017/pedidos-food-truck-e2e';
const REQUIRED_DB_SUFFIX = '-e2e';

// Extrae el nombre de la base de una cadena de conexión (`mongodb://host:puerto/base?opciones`).
function getDatabaseName(uri) {
  const match = /^mongodb(?:\+srv)?:\/\/[^/]+\/([^/?]+)/.exec(uri);
  return match ? decodeURIComponent(match[1]) : null;
}

// Solo se acepta una base cuyo nombre termine en `-e2e`: así los tests nunca escriben
// ni vacían la base de desarrollo (`pedidos-food-truck`).
function resolveE2eMongoUri() {
  const uri = (process.env.E2E_MONGODB_URI ?? '').trim() || DEFAULT_E2E_MONGODB_URI;
  const dbName = getDatabaseName(uri);

  if (!dbName || !dbName.endsWith(REQUIRED_DB_SUFFIX)) {
    throw new Error(
      `E2E_MONGODB_URI debe indicar una base de datos cuyo nombre termine en "${REQUIRED_DB_SUFFIX}" ` +
        `(por ejemplo "pedidos-food-truck-e2e"). Se cancelan los tests e2e para no tocar otra base.`,
    );
  }

  return { uri, dbName };
}

export const { uri: E2E_MONGODB_URI, dbName: E2E_DB_NAME } = resolveE2eMongoUri();

// Puertos distintos de los de desarrollo (3000 y 5173) para no reutilizar nunca esos servidores.
export const BACKEND_PORT = 3001;
export const FRONTEND_PORT = 5174;
export const BACKEND_URL = `http://localhost:${BACKEND_PORT}`;
export const FRONTEND_URL = `http://localhost:${FRONTEND_PORT}`;
export const API_URL = `${BACKEND_URL}/api`;

// Colección del modelo `Pedido` de Mongoose.
export const ORDERS_COLLECTION = 'pedidos';
