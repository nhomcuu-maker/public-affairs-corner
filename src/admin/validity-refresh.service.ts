import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import * as sql from '../database/db-types';

// Tính lại hiệu lực văn bản theo ngày (văn bản đến ngày hết hiệu lực, văn bản thay thế đến ngày áp dụng...).
// Trước đây chỉ chạy khi có người mở trang quản trị. Render gói miễn phí ngủ khi không có truy cập,
// nên chạy cả lúc máy chủ khởi động (sau 45 giây) và lặp lại mỗi 6 giờ.
const INITIAL_DELAY_MS = 45 * 1000;
const INTERVAL_MS = 6 * 60 * 60 * 1000;
// Bài nằm trong Thùng rác đủ chừng này ngày thì bị xóa vĩnh viễn (db/postgres/09, sql/17).
export const TRASH_KEEP_DAYS = 7;

@Injectable()
export class ValidityRefreshService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(ValidityRefreshService.name);
  private initialTimer: NodeJS.Timeout | null = null;
  private timer: NodeJS.Timeout | null = null;
  private running = false;
  lastRunAt: string | null = null;
  lastError: string | null = null;

  constructor(private readonly db: DatabaseService) {}

  onModuleInit(): void {
    if (process.env.NODE_ENV === 'test' || process.env.DISABLE_VALIDITY_REFRESH === 'true') return;
    this.initialTimer = setTimeout(() => { void this.runScheduled(); }, INITIAL_DELAY_MS);
    this.initialTimer.unref();
    this.timer = setInterval(() => { void this.runScheduled(); }, INTERVAL_MS);
    this.timer.unref();
  }

  onModuleDestroy(): void {
    if (this.initialTimer) clearTimeout(this.initialTimer);
    if (this.timer) clearInterval(this.timer);
    this.initialTimer = null;
    this.timer = null;
  }

  private async runScheduled(): Promise<void> {
    await this.runOnce();
    await this.purgeTrash();
  }

  // Mỗi bài một giao dịch: một bài lỗi không giữ lại các bài khác. Điều kiện 7 ngày được CSDL kiểm lại.
  async purgeTrash(): Promise<number> {
    const d = this.db.dialect;
    let purged = 0;
    try {
      const due = await this.db.request().query(
        `SELECT id FROM ${d.tbl('knowledge_item')} WHERE deleted_at IS NOT NULL ORDER BY deleted_at;`,
      );
      for (const row of due.recordset as { id: number }[]) {
        try {
          await this.db.transaction(async (req) => {
            const res = await req().input('i', sql.BigInt, row.id).query(d.isPg
              ? `SELECT gds_purge_trashed_item(@i) AS ok;`
              : `EXEC dbo.usp_purge_trashed_item @item_id=@i;`);
            if (res.recordset?.[0]?.ok) purged++;
          });
        } catch (err) {
          this.logger.warn(`Không xóa vĩnh viễn được bài ${row.id}: ${err instanceof Error ? err.message : String(err)}`);
        }
      }
    } catch (err) {
      this.logger.warn(`Không đọc được Thùng rác: ${err instanceof Error ? err.message : String(err)}`);
    }
    return purged;
  }

  async runOnce(): Promise<boolean> {
    if (this.running) return false;
    this.running = true;
    const d = this.db.dialect;
    try {
      await this.db.transaction(async (req) => {
        await req().query(d.isPg ? `SELECT usp_refresh_legal_validity(NULL);` : `EXEC dbo.usp_refresh_legal_validity @as_of=NULL;`);
      });
      this.lastRunAt = new Date().toISOString();
      this.lastError = null;
      return true;
    } catch (err) {
      this.lastError = err instanceof Error ? err.message : String(err);
      this.logger.warn(`Không tính lại được hiệu lực văn bản: ${this.lastError}`);
      return false;
    } finally {
      this.running = false;
    }
  }
}
