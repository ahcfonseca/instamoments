import { StandardSchemaValidationPipe } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import { httpLoggingMiddleware } from '../common/middleware/http-logging.middleware.js';
import { requestIdMiddleware } from '../common/middleware/request-id.middleware.js';

export function configureApp(app: INestApplication): void {
  app.use(requestIdMiddleware);
  app.use(httpLoggingMiddleware);

  app.useGlobalPipes(new StandardSchemaValidationPipe({ transform: true }));
}
