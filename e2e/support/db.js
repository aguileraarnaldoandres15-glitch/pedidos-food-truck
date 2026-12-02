// Acceso directo a la base e2e para preparar datos y verificar lo que guardó el backend.
import { MongoClient } from 'mongodb';
import { E2E_MONGODB_URI, E2E_DB_NAME, ORDERS_COLLECTION } from './e2eEnv.js';

export async function connectE2eDb() {
  const client = new MongoClient(E2E_MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
  await client.connect();
  const db = client.db(E2E_DB_NAME);

  // Segunda barrera: nunca operar sobre una base que no sea la e2e.
  if (db.databaseName !== E2E_DB_NAME) {
    await client.close();
    throw new Error('La conexión e2e no apunta a la base de datos esperada.');
  }

  const orders = db.collection(ORDERS_COLLECTION);

  return {
    // Vacía solo la colección de pedidos de la base e2e.
    clearOrders: () => orders.deleteMany({}),

    // Inserta pedidos con el mismo formato que guarda el backend (sin `__v`).
    insertOrders: (docs) => orders.insertMany(docs.map((doc) => ({ ...doc }))),

    findOrders: (filter = {}) => orders.find(filter).toArray(),

    countOrders: () => orders.countDocuments(),

    close: () => client.close(),
  };
}

// Arma un pedido para insertar en la base con el total calculado como lo hace el backend.
export function buildOrder({ cliente, items, estado = 'recibido', fecha }) {
  const total = Math.round(items.reduce((sum, item) => sum + item.cantidad * item.precioUnitario, 0) * 100) / 100;
  return { cliente, items, total, estado, fecha: new Date(fecha) };
}
