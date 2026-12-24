import { NestFactory } from '@nestjs/core';
import { AppModule } from '@/src/app.module';
import * as cookieParser from 'cookie-parser';
import { Logger, ValidationPipe } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import { CorsOptions } from '@nestjs/common/interfaces/external/cors-options.interface';
import { clerkMiddleware } from '@clerk/express'; // Clerk's Express middleware
import { json, urlencoded } from 'express';
import * as path from 'path';
async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    rawBody: true,
  });

  const isDevelopment = process.env.NODE_ENV === 'development';

  const corsOptions: CorsOptions = {
    origin: isDevelopment
      ? true
      : ['https://leo-app-develop.vercel.app', 'https://www.tryleo.ai'],
    credentials: true,
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
  };

  app.enableCors(corsOptions);

  // Important: Don't use body parser middleware for webhooks
  // This ensures the raw body is preserved for signature verification
  app.use((req, res, next) => {
    // Skip body parsing for webhook endpoints
    if (
      req.originalUrl === '/subscription/webhook' ||
      req.originalUrl === '/clerk/webhooks'
    ) {
      next();
    } else {
      json({ limit: '50mb' })(req, res, next);
    }
  });

  app.use((req, res, next) => {
    // Skip body parsing for webhook endpoints
    if (
      req.originalUrl === '/subscription/webhook' ||
      req.originalUrl === '/clerk/webhooks'
    ) {
      next();
    } else {
      urlencoded({ extended: true, limit: '50mb' })(req, res, next);
    }
  });

  app.use(cookieParser());
  app.useLogger(new Logger());
  app.useGlobalPipes(new ValidationPipe({ transform: true }));
  app.use(
    clerkMiddleware({
      authorizedParties: isDevelopment
        ? undefined
        : ['https://leo-app-develop.vercel.app', 'https://www.tryleo.ai'],
    }),
  );
  if (isDevelopment) {
    app.useStaticAssets(path.join(__dirname, '..', 'public'));
  } else {
    // Serve static assets in production from the 'dist/assets' folder
    app.useStaticAssets(path.join(__dirname, '..', 'dist', 'assets'));
  }

  app.enableShutdownHooks();

  const port = process.env.PORT ?? 4000;
  await app.listen(port);
}
bootstrap();
