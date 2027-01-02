import { Controller, Get } from '@nestjs/common';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseService } from '../database/database.service';

@Controller('api/health')
export class HealthController {
  constructor(private readonly database: DatabaseService) {}

  @Get()
  async health(): Promise<{
    ok: true;
    db: 'connected';
    engine: string;
    ollama: { configured: boolean; provider: string; model: string | null; status: string };
    index: { publishedCount: number; ragChunksExists: boolean };
  }> {
    await this.database.request().query('SELECT 1 AS ok');
    const d = this.database.dialect;

    let publishedCount = 0;
    try {
      const cntRes = await this.database.request().query(
        `SELECT COUNT(*) AS cnt FROM ${d.tbl('knowledge_version')} kv
         JOIN ${d.tbl('knowledge_item')} ki ON ki.id = kv.item_id AND ki.deleted_at IS NULL
         WHERE kv.editorial_status = 'published' AND kv.withdrawn_at IS NULL;`,
      );
      publishedCount = Number(cntRes.recordset[0]?.cnt ?? 0);
    } catch {
      publishedCount = 0;
    }

    const provider = (process.env.AI_PROVIDER || 'ollama').trim().toLowerCase();
    const model = process.env.AI_MODEL?.trim() || null;
    const configured = Boolean(model && (provider === 'ollama' || process.env.AI_API_KEY?.trim()));
    let ollamaStatus = configured ? 'configured' : 'not_configured';

    if (provider === 'ollama' && configured) {
      const base = (process.env.AI_BASE_URL?.trim() || 'http://127.0.0.1:11434').replace(/\/v1\/?$/, '');
      try {
        const res = await fetch(`${base}/api/tags`, { signal: AbortSignal.timeout(1500) });
        ollamaStatus = res.ok ? 'online' : `http_${res.status}`;
      } catch {
        ollamaStatus = 'unreachable';
      }
    }

    const ragChunksExists = existsSync(join(process.cwd(), 'data', 'law_rag', 'processed', 'chunks.jsonl'));

    return {
      ok: true,
      db: 'connected',
      engine: d.isPg ? 'postgres' : 'mssql',
      ollama: { configured, provider, model, status: ollamaStatus },
      index: { publishedCount, ragChunksExists },
    };
  }
}
