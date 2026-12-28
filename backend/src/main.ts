import { ConsoleLogger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { configureApp } from './config/configure-app.js';
import type { Environment } from './config/env.schema.js';

async function bootstrap() {
  const logger = new ConsoleLogger({
    json: true,
    structuredParams: true,
    flattenParams: true,
  });

  const app = await NestFactory.create(AppModule, {
    logger,
  });

  const configService = app.get<ConfigService<Environment>>(ConfigService);

  configureApp(app);
  app.enableShutdownHooks();

  const port = configService.getOrThrow('PORT', { infer: true });
  const environment = configService.getOrThrow('NODE_ENV', { infer: true });

  await app.listen(port);

  logger.log(
    'Server listening',
    {
      event: 'server.listening',
      port,
      environment,
    },
    'Bootstrap',
  );
}

await bootstrap();
