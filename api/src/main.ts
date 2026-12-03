import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // Librarians upload whole books as text, so allow bigger request bodies
  app.useBodyParser('json', { limit: '10mb' });

  // Check every request body against its DTO, and drop fields the DTO doesn't list
  app.useGlobalPipes(new ValidationPipe({ whitelist: true }));

  // Let the React app (a different origin) call this API
  app.enableCors();

  await app.listen(process.env.PORT ?? 3000);
}

bootstrap();
