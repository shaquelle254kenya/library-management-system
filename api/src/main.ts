import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Check every request body against its DTO, and drop fields the DTO doesn't list
  app.useGlobalPipes(new ValidationPipe({ whitelist: true }));

  // Let the React app (a different origin) call this API
  app.enableCors();

  await app.listen(process.env.PORT ?? 3000);
}

bootstrap();
