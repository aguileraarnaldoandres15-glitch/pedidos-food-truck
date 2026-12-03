import mongoose from 'mongoose';

const CONNECTED = 1;

// Evita que un error de conexión posterior al arranque cierre el proceso.
mongoose.connection.on('error', (error) => {
  console.error(`Error en la conexión con MongoDB: ${error.name}`);
});

mongoose.connection.on('disconnected', () => {
  console.warn('MongoDB desconectado');
});

// Intento de conexión en curso, compartido por todos los requests que llegan mientras tanto.
let pendingConnection = null;
let missingUriWarned = false;

/**
 * Asegura la conexión a MongoDB sin cerrar el proceso si falla. Pensada para llamarse en cada
 * request (necesario en Vercel, donde cada instancia arranca sin conexión):
 * - si ya hay una conexión abierta, la reutiliza (también la de `mongodb-memory-server` en los tests);
 * - si hay un intento en curso, devuelve esa misma promesa;
 * - si un intento anterior falló, vuelve a intentar.
 * Nunca rechaza la promesa.
 * @param {string | undefined} uri
 * @returns {Promise<boolean>} true si hay conexión.
 */
export function connectDB(uri) {
  if (mongoose.connection.readyState === CONNECTED) {
    return Promise.resolve(true);
  }

  if (!uri) {
    if (!missingUriWarned) {
      console.warn('MONGODB_URI no está definida: la API funciona sin base de datos');
      missingUriWarned = true;
    }
    return Promise.resolve(false);
  }

  if (pendingConnection) {
    return pendingConnection;
  }

  pendingConnection = Promise.resolve()
    .then(() => mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 }))
    .then(() => {
      console.log('Conectado a MongoDB');
      return true;
    })
    .catch((error) => {
      // Se registra solo el tipo de error para no exponer la cadena de conexión.
      console.error(`No se pudo conectar a MongoDB: ${error?.name ?? 'Error'}`);
      return false;
    })
    .finally(() => {
      // Se libera siempre: si falló, el próximo llamado reintenta.
      pendingConnection = null;
    });

  return pendingConnection;
}
