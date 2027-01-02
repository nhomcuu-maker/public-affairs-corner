import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { setDefaultAutoSelectFamilyAttemptTimeout } from 'node:net';
import { join } from 'node:path';
import { json, urlencoded } from 'express';
import type { Request, Response, NextFunction } from 'express';
import { AppModule } from './app.module';

// Trang có cả IPv4 và IPv6: mặc định Node chỉ chờ mỗi địa chỉ 250 ms, máy chủ ở xa thì báo ETIMEDOUT oan.
setDefaultAutoSelectFamilyAttemptTimeout(5000);

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.set('trust proxy', 1);
  app.use(json({ limit: '16mb' }));
  app.use(urlencoded({ extended: true, limit: '16mb' }));
  // Global security headers + internal diagnostic restriction in development only.
  app.use((req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
    if (process.env.NODE_ENV === 'production') {
      res.setHeader('Strict-Transport-Security', 'max-age=15552000; includeSubDomains');
    }
    if (
      req.path === '/kiem-tra-he-thong.html' ||
      req.path === '/kiem-tra-ban-nhap.html' ||
      req.path === '/demo.html' ||
      req.path === '/mvp-noi-bo.html'
    ) {
      const ip = req.socket.remoteAddress ?? '';
      if (process.env.NODE_ENV !== 'development' ||
          !['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(ip)) {
        res.status(404).send('Not Found');
        return;
      }
      res.setHeader('Cache-Control', 'no-store');
    }
    next();
  });
  // One origin for frontend + API. Serve ONLY public/, never root or .env.
  app.useStaticAssets(join(process.cwd(), 'public'), { index: 'index.html', dotfiles: 'deny' });
  const port = Number(process.env.PORT ?? 3001);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT is invalid');
  }
  // Bind to localhost in development. Do not expose dev preview on a LAN.
  await app.listen(port, process.env.NODE_ENV === 'production' ? '0.0.0.0' : '127.0.0.1');
  console.log(`Website: http://127.0.0.1:${port}/`);
  console.log(`Goc Dan Sinh API: http://127.0.0.1:${port}/api/health`);
}

void bootstrap();
