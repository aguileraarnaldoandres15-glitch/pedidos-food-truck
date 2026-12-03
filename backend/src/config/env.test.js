import { describe, it, expect } from 'vitest';
import { loadEnv, parseOrigins, isProduction } from './env.js';

const ATLAS_URI = 'mongodb+srv://usuario:clave-secreta@cluster0.ejemplo.mongodb.net/pedidos-food-truck';

describe('parseOrigins', () => {
  it('acepta un único origen', () => {
    expect(parseOrigins('http://localhost:5173')).toEqual(['http://localhost:5173']);
  });

  it('acepta varios orígenes separados por coma, quitando espacios, barras finales y vacíos', () => {
    expect(
      parseOrigins(' https://pedidos.vercel.app/ , https://pedidos-git-rama-equipo.vercel.app ,, '),
    ).toEqual(['https://pedidos.vercel.app', 'https://pedidos-git-rama-equipo.vercel.app']);
  });

  it('devuelve una lista vacía si no hay valor', () => {
    expect(parseOrigins(undefined)).toEqual([]);
    expect(parseOrigins('')).toEqual([]);
    expect(parseOrigins(' , ')).toEqual([]);
  });
});

describe('isProduction', () => {
  it('es producción con NODE_ENV=production o en Vercel (VERCEL=1)', () => {
    expect(isProduction({ NODE_ENV: 'production' })).toBe(true);
    expect(isProduction({ VERCEL: '1' })).toBe(true);
  });

  it('no es producción en local ni en tests', () => {
    expect(isProduction({})).toBe(false);
    expect(isProduction({ NODE_ENV: 'test' })).toBe(false);
    expect(isProduction({ NODE_ENV: 'development' })).toBe(false);
  });
});

describe('loadEnv fuera de producción', () => {
  it('sin variables usa los valores locales por defecto y no falla', () => {
    expect(loadEnv({})).toEqual({
      PORT: 3000,
      MONGODB_URI: undefined,
      CORS_ORIGINS: ['http://localhost:5173'],
    });
  });

  it('mantiene el funcionamiento de E2E con un único origen y puerto propios', () => {
    const env = loadEnv({
      NODE_ENV: 'test',
      PORT: '3001',
      MONGODB_URI: 'mongodb://127.0.0.1:27017/pedidos-food-truck-e2e',
      CORS_ORIGIN: 'http://localhost:5174',
    });

    expect(env).toEqual({
      PORT: 3001,
      MONGODB_URI: 'mongodb://127.0.0.1:27017/pedidos-food-truck-e2e',
      CORS_ORIGINS: ['http://localhost:5174'],
    });
  });
});

describe('loadEnv en producción', () => {
  it('falla nombrando todas las variables obligatorias que faltan', () => {
    expect(() => loadEnv({ NODE_ENV: 'production' })).toThrow(
      'Faltan variables de entorno obligatorias en producción: MONGODB_URI, CORS_ORIGIN',
    );
  });

  it('en Vercel falla si CORS_ORIGIN está vacío, sin mostrar el valor de las demás variables', () => {
    let error;
    try {
      loadEnv({ VERCEL: '1', MONGODB_URI: ATLAS_URI, CORS_ORIGIN: ' , ' });
    } catch (caught) {
      error = caught;
    }

    expect(error).toBeInstanceOf(Error);
    expect(error.message).toMatch(/CORS_ORIGIN/);
    expect(error.message).not.toMatch(/MONGODB_URI|clave-secreta|cluster0/);
  });

  it('con todas las variables devuelve la configuración con varios orígenes', () => {
    const env = loadEnv({
      VERCEL: '1',
      MONGODB_URI: ATLAS_URI,
      CORS_ORIGIN: 'https://pedidos.vercel.app,https://pedidos-git-rama-equipo.vercel.app',
    });

    expect(env.MONGODB_URI).toBe(ATLAS_URI);
    expect(env.CORS_ORIGINS).toEqual([
      'https://pedidos.vercel.app',
      'https://pedidos-git-rama-equipo.vercel.app',
    ]);
  });
});
