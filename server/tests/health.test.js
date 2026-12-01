import { afterEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import app from '../src/app.js';

const originalDbDescriptor = Object.getOwnPropertyDescriptor(mongoose.connection, 'db');

afterEach(() => {
  if (originalDbDescriptor) {
    Object.defineProperty(mongoose.connection, 'db', originalDbDescriptor);
  } else {
    delete mongoose.connection.db;
  }
  vi.restoreAllMocks();
});

describe('GET /api/health', () => {
  it('devuelve 200 y estado ok cuando la base de datos responde al ping', async () => {
    vi.spyOn(mongoose.connection, 'readyState', 'get').mockReturnValue(1);
    Object.defineProperty(mongoose.connection, 'db', {
      value: { command: vi.fn().mockResolvedValue({ ok: 1 }) },
      configurable: true,
      writable: true,
    });

    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok', db: 'up' });
  });

  it('devuelve 503 y estado down cuando no hay conexion', async () => {
    vi.spyOn(mongoose.connection, 'readyState', 'get').mockReturnValue(0);

    const response = await request(app).get('/api/health');

    expect(response.status).toBe(503);
    expect(response.body).toEqual({ status: 'error', db: 'down' });
  });

  it('devuelve 503 y estado down cuando falla el ping', async () => {
    vi.spyOn(mongoose.connection, 'readyState', 'get').mockReturnValue(1);
    Object.defineProperty(mongoose.connection, 'db', {
      value: { command: vi.fn().mockRejectedValue(new Error('ping failed')) },
      configurable: true,
      writable: true,
    });

    const response = await request(app).get('/api/health');

    expect(response.status).toBe(503);
    expect(response.body).toEqual({ status: 'error', db: 'down' });
  });
});

describe('Rutas inexistentes', () => {
  it('devuelve 404 en json con mensaje Route not found', async () => {
    const response = await request(app).get('/ruta-inexistente');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: 'Route not found' });
  });
});
