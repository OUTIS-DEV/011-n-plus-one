import 'reflect-metadata';
import { resolve } from 'node:path';
import dotenv from 'dotenv';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { loadConfig } from './config';

async function bootstrap(): Promise<void> {
  dotenv.config({ path: resolve(process.cwd(), '.env') });
  const config = loadConfig();
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('api');
  app.enableShutdownHooks();
  await app.listen(config.port, '127.0.0.1');
  console.log(`Team dashboard API listening on http://127.0.0.1:${config.port}/api`);
}

void bootstrap();
