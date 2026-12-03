import { describe, it, expect, vi, afterEach } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import app from '../app.js';
import * as db from '../config/db.js';
import * as orderService from '../services/order.service.js';

const INTERNAL_ERROR_BODY = {
  error: { code: 'INTERNAL_ERROR', message: 'Error interno del servidor. Intentá de nuevo más tarde' },
};

const VALID_ID = '507f1f77bcf86cd799439011';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

describe('requireDatabase: conexión asegurada antes de /api/pedidos', () => {
  it.each([
    ['get', '/api/pedidos', undefined],
    ['get', '/api/pedidos/pendientes', undefined],
    ['post', '/api/pedidos', { cliente: 'Ana', items: [{ nombre: 'Taco', cantidad: 1, precioUnitario: 100 }] }],
    ['patch', `/api/pedidos/${VALID_ID}/estado`, { estado: 'en preparación' }],
  ])(
    '%s %s sin conexión responde 500 INTERNAL_ERROR con el formato del contrato y sin ejecutar el endpoint',
    async (method, path, body) => {
      vi.spyOn(db, 'connectDB').mockResolvedValue(false);
      const serviceSpies = ['createOrder', 'listOrders', 'listPendingOrders', 'updateOrderStatus'].map((name) =>
        vi.spyOn(orderService, name),
      );

      const pending = request(app)[method](path);
      const response = body === undefined ? await pending : await pending.send(body);

      expect(response.status).toBe(500);
      expect(response.headers['content-type']).toMatch(/application\/json/);
      expect(response.body).toEqual(INTERNAL_ERROR_BODY);
      for (const spy of serviceSpies) {
        expect(spy).not.toHaveBeenCalled();
      }
    },
  );

  it('con conexión deja pasar el request al endpoint', async () => {
    const connectSpy = vi.spyOn(db, 'connectDB').mockResolvedValue(true);
    vi.spyOn(orderService, 'listOrders').mockResolvedValue([]);

    const response = await request(app).get('/api/pedidos');

    expect(connectSpy).toHaveBeenCalledTimes(1);
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: [] });
  });
});

describe('GET /api/health asegura la conexión y responde de forma controlada', () => {
  it('intenta conectar y, si no lo logra, responde 200 con db disconnected', async () => {
    const connectSpy = vi.spyOn(db, 'connectDB').mockResolvedValue(false);

    const response = await request(app).get('/api/health');

    expect(connectSpy).toHaveBeenCalledTimes(1);
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: { status: 'ok', db: 'disconnected' } });
  });

  it('ante un error inesperado al conectar responde 200 con db disconnected, sin 500', async () => {
    vi.spyOn(db, 'connectDB').mockRejectedValue(new Error('fallo inesperado'));

    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toMatch(/application\/json/);
    expect(response.body).toEqual({ data: { status: 'ok', db: 'disconnected' } });
  });
});

describe('CORS con uno o varios orígenes (CORS_ORIGIN)', () => {
  // Se recarga la app con la variable indicada. Se usa una ruta inexistente: CORS responde
  // antes del ruteo y así el test no depende de la base de datos.
  async function loadAppWithCors(corsOrigin) {
    vi.stubEnv('CORS_ORIGIN', corsOrigin);
    vi.resetModules();
    // Mongoose es una instancia única: hay que quitar el modelo antes de volver a importar `order.model.js`.
    mongoose.deleteModel('Pedido');
    const { default: freshApp } = await import('../app.js');
    return freshApp;
  }

  async function allowedOriginFor(appInstance, origin) {
    const response = await request(appInstance).get('/api/ruta-inexistente').set('Origin', origin);
    return response.headers['access-control-allow-origin'];
  }

  it('con un único origen (local y E2E) permite solo ese origen', async () => {
    const corsApp = await loadAppWithCors('http://localhost:5174');

    expect(await allowedOriginFor(corsApp, 'http://localhost:5174')).toBe('http://localhost:5174');
    expect(await allowedOriginFor(corsApp, 'https://otro-sitio.example')).toBeUndefined();
  });

  it('con varios orígenes separados por coma permite cada uno y rechaza los demás', async () => {
    const corsApp = await loadAppWithCors(
      'https://pedidos.vercel.app, https://pedidos-git-rama-equipo.vercel.app/',
    );

    expect(await allowedOriginFor(corsApp, 'https://pedidos.vercel.app')).toBe('https://pedidos.vercel.app');
    expect(await allowedOriginFor(corsApp, 'https://pedidos-git-rama-equipo.vercel.app')).toBe(
      'https://pedidos-git-rama-equipo.vercel.app',
    );
    expect(await allowedOriginFor(corsApp, 'https://otro.vercel.app')).toBeUndefined();
  });

  it('sin CORS_ORIGIN (fuera de producción) mantiene el frontend local por defecto', async () => {
    const corsApp = await loadAppWithCors('');

    expect(await allowedOriginFor(corsApp, 'http://localhost:5173')).toBe('http://localhost:5173');
  });
});
