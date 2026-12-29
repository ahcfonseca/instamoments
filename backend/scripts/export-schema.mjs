import { NestFactory } from '@nestjs/core';

// Build the development schema without listening or using a real database.
process.env.NODE_ENV = 'development';
process.env.DATABASE_URL = 'postgresql://schema@127.0.0.1:1/schema';
const { AppModule } = await import('../dist/app.module.js');
const app = await NestFactory.create(AppModule, {
  logger: false,
  abortOnError: false,
});
try {
  await app.init();
} finally {
  await app.close();
}
