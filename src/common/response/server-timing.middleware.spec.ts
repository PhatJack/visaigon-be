import { createServer } from 'node:http';
import type { Request, Response } from 'express';
import request from 'supertest';
import { serverTiming } from './server-timing.middleware.js';

describe('serverTiming', () => {
  it('adds request timing to JSON, errors, redirects and empty responses without replacing existing metrics', async () => {
    const app = createServer((req, res) => {
      serverTiming(req as Request, res as Response, () => {
        if (req.url === '/success') {
          res.setHeader('Server-Timing', 'auth_lookup;dur=1.2');
          res.setHeader('Set-Cookie', 'session=test; HttpOnly');
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ success: true }));
        } else if (req.url === '/error') {
          res.writeHead(401);
          res.end('Unauthorized');
        } else if (req.url === '/redirect') {
          res.writeHead(302, { Location: '/success' });
          res.end();
        } else if (req.url === '/direct') {
          res.writeHead(201, 'Created', { 'X-Test': 'kept' });
          res.end();
        } else {
          res.writeHead(204);
          res.end();
        }
      });
    });

    for (const [path, status] of [['/success', 200], ['/error', 401], ['/redirect', 302], ['/health', 204], ['/direct', 201]] as const) {
      const response = await request(app).get(path).expect(status);
      const timing = response.headers['server-timing'] as string;
      expect(timing).toMatch(/(?:^|, )app_total;dur=\d+\.\d$/);
      expect(timing.match(/app_total;/g)).toHaveLength(1);
      if (path === '/success') {
        expect(timing).toContain('auth_lookup;dur=1.2');
        expect(response.body).toEqual({ success: true });
        expect(response.headers['set-cookie'][0]).toContain('HttpOnly');
      }
      if (path === '/redirect') expect(response.headers.location).toBe('/success');
      if (path === '/health') expect(response.text).toBe('');
      if (path === '/direct') expect(response.headers['x-test']).toBe('kept');
    }
  });
});
