import express from 'express';
import cors from 'cors';
import { env } from './config/env.js';
import apiRouter from './routes/index.js';
import { errorMiddleware, notFoundMiddleware } from './middlewares/error.middleware.js';

// Punto de entrada de Vercel: exporta la app por defecto y asegura la conexión a MongoDB en cada
// request que la necesita (ver `routes/index.js`). En local la levanta `src/server.js`.
const app = express();

// Uno o varios orígenes (`CORS_ORIGIN` separado por coma): se responde solo al que coincide.
app.use(cors({ origin: env.CORS_ORIGINS }));
app.use(express.json());

app.use('/api', apiRouter);

app.use(notFoundMiddleware);
app.use(errorMiddleware);

export default app;
