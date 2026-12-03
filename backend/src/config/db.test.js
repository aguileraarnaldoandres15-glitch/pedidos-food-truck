import { describe, it, expect, vi, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';
import mongoose from 'mongoose';
import { connectDB } from './db.js';
import { connectMemoryDb, disconnectMemoryDb } from '../../test/memoryDb.js';

// URI de ejemplo con credenciales falsas: nunca debe aparecer en los logs.
const FAKE_URI = 'mongodb://usuario:clave-secreta@host-inexistente:27017/pedidos-food-truck';

function createConnectionError() {
  const error = new Error(`No se pudo conectar a ${FAKE_URI}`);
  error.name = 'MongooseServerSelectionError';
  return error;
}

let consoleErrorSpy;

beforeEach(() => {
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('connectDB sin conexión abierta', () => {
  it('devuelve false sin intentar conectar si no hay URI', async () => {
    const connectSpy = vi.spyOn(mongoose, 'connect');

    await expect(connectDB(undefined)).resolves.toBe(false);
    await expect(connectDB('')).resolves.toBe(false);
    expect(connectSpy).not.toHaveBeenCalled();
  });

  it('comparte el intento en curso entre llamadas simultáneas', async () => {
    let resolveConnect;
    const connectSpy = vi.spyOn(mongoose, 'connect').mockImplementation(
      () => new Promise((resolve) => {
        resolveConnect = resolve;
      }),
    );

    const first = connectDB(FAKE_URI);
    const second = connectDB(FAKE_URI);

    expect(second).toBe(first);
    await vi.waitFor(() => expect(connectSpy).toHaveBeenCalledTimes(1));

    resolveConnect(mongoose);

    await expect(first).resolves.toBe(true);
    await expect(second).resolves.toBe(true);
    expect(connectSpy).toHaveBeenCalledTimes(1);
  });

  it('reintenta si el intento anterior falló', async () => {
    const connectSpy = vi
      .spyOn(mongoose, 'connect')
      .mockRejectedValueOnce(createConnectionError())
      .mockResolvedValueOnce(mongoose);

    await expect(connectDB(FAKE_URI)).resolves.toBe(false);
    await expect(connectDB(FAKE_URI)).resolves.toBe(true);
    expect(connectSpy).toHaveBeenCalledTimes(2);
  });

  it('no rechaza la promesa aunque mongoose.connect lance un error sincrónico', async () => {
    vi.spyOn(mongoose, 'connect').mockImplementation(() => {
      throw createConnectionError();
    });

    await expect(connectDB(FAKE_URI)).resolves.toBe(false);
  });

  it('registra solo el tipo de error, sin exponer la cadena de conexión', async () => {
    vi.spyOn(mongoose, 'connect').mockRejectedValueOnce(createConnectionError());

    await connectDB(FAKE_URI);

    const logged = consoleErrorSpy.mock.calls.flat().join(' ');
    expect(logged).toMatch(/MongooseServerSelectionError/);
    expect(logged).not.toMatch(/clave-secreta|host-inexistente|usuario/);
  });
});

describe('connectDB con una conexión ya abierta (mongodb-memory-server)', () => {
  beforeAll(async () => {
    await connectMemoryDb();
  }, 60_000);

  afterAll(async () => {
    await disconnectMemoryDb();
  });

  it('reutiliza la conexión sin volver a llamar a mongoose.connect, aunque no haya URI', async () => {
    const connectSpy = vi.spyOn(mongoose, 'connect');

    expect(mongoose.connection.readyState).toBe(1);
    await expect(connectDB(FAKE_URI)).resolves.toBe(true);
    await expect(connectDB(undefined)).resolves.toBe(true);
    expect(connectSpy).not.toHaveBeenCalled();
  });
});
