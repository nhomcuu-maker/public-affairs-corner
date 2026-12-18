import { ForbiddenException, HttpException, HttpStatus } from '@nestjs/common';
import type { Request, Response } from 'express';

const buckets = new Map<string, { count: number; reset: number }>();

/**
 * Enforces same-origin/same-site requests and disables caching on sensitive endpoints.
 */
export function sameSiteOnly(req: Request, res: Response): void {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex,nofollow');
  const origin = req.header('origin');
  const site = req.header('sec-fetch-site');
  if (site === 'cross-site') {
    throw new ForbiddenException('Yêu cầu từ website khác không được chấp nhận.');
  }
  if (origin) {
    try {
      const url = new URL(origin);
      if (url.host !== req.header('host') || !['http:', 'https:'].includes(url.protocol)) {
        throw new Error('bad');
      }
    } catch {
      throw new ForbiddenException('Nguồn yêu cầu không hợp lệ.');
    }
  } else if (site !== 'same-origin') {
    throw new ForbiddenException('Cần gửi yêu cầu từ chính website.');
  }
}

/**
 * Simple in-memory per-IP rate limiter using Express req.ip (respects trust proxy).
 */
export function limitPerIp(req: Request, bucket: string, max: number, windowMs: number): void {
  const now = Date.now();
  const ip = req.ip || req.socket.remoteAddress || 'local';
  const key = `${bucket}:${ip}`;
  if (buckets.size > 4000) {
    for (const [k, v] of buckets) {
      if (v.reset < now) buckets.delete(k);
    }
  }
  let slot = buckets.get(key);
  if (!slot || slot.reset < now) {
    slot = { count: 0, reset: now + windowMs };
    buckets.set(key, slot);
  }
  if (++slot.count > max) {
    throw new HttpException('Bạn thao tác quá nhanh, vui lòng thử lại sau ít phút.', HttpStatus.TOO_MANY_REQUESTS);
  }
}
