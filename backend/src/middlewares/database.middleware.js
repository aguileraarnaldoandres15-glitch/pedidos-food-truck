import { env } from '../config/env.js';
import { connectDB } from '../config/db.js';
import { AppError } from '../utils/appError.js';

// Asegura la conexión a MongoDB antes de las rutas que usan la base.
// En Vercel cada instancia arranca sin conexión: se conecta en el primer request y se reutiliza después.
// Si no hay conexión se responde el 500 del contrato sin ejecutar el endpoint ni esperar el timeout de Mongoose.
export async function requireDatabase(req, res, next) {
  const connected = await connectDB(env.MONGODB_URI);

  if (!connected) {
    throw new AppError(500, 'INTERNAL_ERROR', 'Error interno del servidor. Intentá de nuevo más tarde');
  }

  next();
}
