import type { NextFunction, Request, Response } from 'express';

export function serverTiming(_request: Request, response: Response, next: NextFunction) {
  const startedAt = performance.now();
  const writeHead = response.writeHead.bind(response);
  response.writeHead = function (statusCode: number, ...args: unknown[]) {
    if (!this.headersSent) {
      this.appendHeader('Server-Timing', `app_total;dur=${(performance.now() - startedAt).toFixed(1)}`);
    }
    return Reflect.apply(writeHead, this, [statusCode, ...args]);
  };
  next();
}
