import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { DatabaseService } from './database.service';

const INITIAL_DELAY_MS = 60 * 1000;
const DAILY_INTERVAL_MS = 24 * 60 * 60 * 1000;

@Injectable()
export class RetentionCleanupService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RetentionCleanupService.name);
  private initialTimer: NodeJS.Timeout | null = null;
  private dailyTimer: NodeJS.Timeout | null = null;
  private running = false;

  constructor(private readonly db: DatabaseService) {}

  onModuleInit(): void {
    if (process.env.NODE_ENV === 'test' || process.env.DISABLE_RETENTION_CLEANUP === 'true') {
      return;
    }
    this.initialTimer = setTimeout(() => {
      void this.runCleanupOnce();
    }, INITIAL_DELAY_MS);
    this.initialTimer.unref();

    this.dailyTimer = setInterval(() => {
      void this.runCleanupOnce();
    }, DAILY_INTERVAL_MS);
    this.dailyTimer.unref();
  }

  onModuleDestroy(): void {
    if (this.initialTimer) {
      clearTimeout(this.initialTimer);
      this.initialTimer = null;
    }
    if (this.dailyTimer) {
      clearInterval(this.dailyTimer);
      this.dailyTimer = null;
    }
  }

  async runCleanupOnce(): Promise<{ conversations: boolean; otpsDeleted: number; sessionsDeleted: number }> {
    if (this.running) {
      return { conversations: false, otpsDeleted: 0, sessionsDeleted: 0 };
    }
    this.running = true;
    const d = this.db.dialect;
    let conversations = false;
    let otpsDeleted = 0;
    let sessionsDeleted = 0;

    try {
      try {
        await this.db.request().query(
          d.isPg
            ? 'SELECT usp_purge_expired_conversations(500);'
            : 'EXEC dbo.usp_purge_expired_conversations @batch_size = 500;',
        );
        conversations = true;
      } catch (err) {
        this.logger.warn(`Bỏ qua dọn hội thoại hết hạn: ${(err as Error).message}`);
      }

      try {
        const otpRes = await this.db.request().query(
          d.isPg
            ? `DELETE FROM auth_email_otp
               WHERE id IN (
                 SELECT id FROM auth_email_otp
                 WHERE expires_at < NOW() - INTERVAL '1 day'
                    OR (consumed_at IS NOT NULL AND consumed_at < NOW() - INTERVAL '1 day')
                 LIMIT 500
               );`
            : `DELETE TOP (500) FROM ${d.tbl('auth_email_otp')}
               WHERE expires_at < DATEADD(DAY, -1, SYSUTCDATETIME())
                  OR (consumed_at IS NOT NULL AND consumed_at < DATEADD(DAY, -1, SYSUTCDATETIME()));`,
        );
        otpsDeleted = Number(otpRes.rowsAffected?.[0] ?? 0);
      } catch (err) {
        this.logger.warn(`Bỏ qua dọn OTP hết hạn: ${(err as Error).message}`);
      }

      try {
        const sessRes = await this.db.request().query(
          d.isPg
            ? `DELETE FROM auth_session
               WHERE token_hash IN (
                 SELECT token_hash FROM auth_session
                 WHERE expires_at < NOW() - INTERVAL '30 days'
                    OR (revoked_at IS NOT NULL AND revoked_at < NOW() - INTERVAL '30 days')
                 LIMIT 500
               );`
            : `DELETE TOP (500) FROM ${d.tbl('auth_session')}
               WHERE expires_at < DATEADD(DAY, -30, SYSUTCDATETIME())
                  OR (revoked_at IS NOT NULL AND revoked_at < DATEADD(DAY, -30, SYSUTCDATETIME()));`,
        );
        sessionsDeleted = Number(sessRes.rowsAffected?.[0] ?? 0);
      } catch (err) {
        this.logger.warn(`Bỏ qua dọn phiên cũ: ${(err as Error).message}`);
      }

      if (otpsDeleted > 0 || sessionsDeleted > 0) {
        this.logger.log(
          `Dọn dữ liệu hết hạn: otp=${otpsDeleted}, session=${sessionsDeleted}, conversation_purge=${conversations}`,
        );
      }
      return { conversations, otpsDeleted, sessionsDeleted };
    } finally {
      this.running = false;
    }
  }
}
