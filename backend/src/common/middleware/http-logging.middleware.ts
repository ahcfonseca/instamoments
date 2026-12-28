import { Logger } from '@nestjs/common';
import { performance } from 'node:perf_hooks';
import type { NextFunction, Request, Response } from 'express';

const logger = new Logger('HTTP');

export function httpLoggingMiddleware(
  request: Request,
  response: Response,
  next: NextFunction,
): void {
  const startedAt = performance.now();
  const requestId: string = response.locals.requestId;

  function recordRequest() {
    // A normal response can emit both events. Log only the first one.
    response.off('finish', recordRequest);
    response.off('close', recordRequest);

    const aborted = !response.writableFinished;
    const statusCode = response.headersSent ? response.statusCode : null;
    // Use only the route template. Raw URLs may contain private data.
    const path: unknown = request.route?.path;
    const fields = {
      event: aborted ? 'http.request.aborted' : 'http.request.completed',
      requestId,
      method: request.method,
      route: typeof path === 'string' ? path : null,
      statusCode,
      durationMs: Math.round((performance.now() - startedAt) * 100) / 100,
    };

    if (aborted) {
      logger.warn('HTTP request aborted', fields);
    } else if (statusCode !== null && statusCode >= 500) {
      logger.error('HTTP request completed', fields);
    } else if (statusCode !== null && statusCode >= 400) {
      logger.warn('HTTP request completed', fields);
    } else {
      logger.log('HTTP request completed', fields);
    }
  }

  response.once('finish', recordRequest);
  response.once('close', recordRequest);
  next();
}
