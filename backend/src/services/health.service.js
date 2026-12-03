import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { connectDB } from '../config/db.js';

const CONNECTED = 1;

// Intenta conectar (o reutiliza la conexión) antes de informar el estado.
// El intento dura como máximo unos 5 s y nunca rechaza; igual se protege para que health
// responda siempre 200 con `db: "disconnected"` en lugar de un error.
export async function getHealthStatus() {
  try {
    await connectDB(env.MONGODB_URI);
  } catch {
    // Se informa `disconnected` más abajo.
  }

  const db = mongoose.connection.readyState === CONNECTED ? 'connected' : 'disconnected';
  return { status: 'ok', db };
}
