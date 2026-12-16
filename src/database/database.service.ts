import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Pool, PoolClient, QueryResult } from 'pg';

export interface DbQueryResult<T = Record<string, unknown>> {
  recordset: T[];
  rowsAffected: number[];
}

type QueryExecutor = {
  query: (text: string, values?: unknown[]) => Promise<QueryResult<Record<string, unknown>>>;
};

/**
 * Converts T-SQL style `@paramName` placeholders (outside `'...'` literals)
 * into PostgreSQL positional parameters `$1, $2, ...`.
 */
function bindNamedParams(sqlText: string, params: Map<string, unknown>): { text: string; values: unknown[] } {
  const values: unknown[] = [];
  const indexByName = new Map<string, number>();
  let out = '';
  let i = 0;
  const n = sqlText.length;

  while (i < n) {
    const ch = sqlText[i];
    // Skip single-quoted string literals (handling '' escapes)
    if (ch === "'") {
      out += ch;
      i += 1;
      while (i < n) {
        out += sqlText[i];
        if (sqlText[i] === "'") {
          if (i + 1 < n && sqlText[i + 1] === "'") {
            i += 1;
            out += sqlText[i];
          } else {
            i += 1;
            break;
          }
        }
        i += 1;
      }
      continue;
    }
    // Skip -- line comments
    if (ch === '-' && i + 1 < n && sqlText[i + 1] === '-') {
      while (i < n && sqlText[i] !== '\n') {
        out += sqlText[i];
        i += 1;
      }
      continue;
    }
    // Replace @identifier (avoiding @@system variables)
    if (ch === '@' && (i + 1 < n && /[A-Za-z_]/.test(sqlText[i + 1]))) {
      let j = i + 1;
      while (j < n && /[A-Za-z0-9_]/.test(sqlText[j])) j += 1;
      const name = sqlText.slice(i + 1, j);
      if (params.has(name)) {
        let idx = indexByName.get(name);
        if (idx === undefined) {
          values.push(params.get(name));
          idx = values.length;
          indexByName.set(name, idx);
        }
        out += `$${idx}`;
        i = j;
        continue;
      }
    }
    out += ch;
    i += 1;
  }
  return { text: out, values };
}

export class PgRequest {
  private readonly params = new Map<string, unknown>();

  constructor(private readonly executor: QueryExecutor) {}

  input(name: string, _typeOrValue: unknown, maybeValue?: unknown): this {
    const val = arguments.length >= 3 ? maybeValue : _typeOrValue;
    this.params.set(name, val === undefined ? null : val);
    return this;
  }

  async query<T = Record<string, unknown>>(sqlText: string): Promise<DbQueryResult<T>> {
    const { text, values } = bindNamedParams(sqlText, this.params);
    const res = await this.executor.query(text, values);
    return {
      recordset: (res.rows ?? []) as T[],
      rowsAffected: [res.rowCount ?? 0],
    };
  }
}

@Injectable()
export class DatabaseService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(DatabaseService.name);
  private pool!: Pool;

  async onModuleInit(): Promise<void> {
    const connectionString = process.env.DATABASE_URL?.trim();
    const useSsl = process.env.PGSSL !== 'false';

    if (connectionString) {
      this.pool = new Pool({
        connectionString,
        ssl: useSsl ? { rejectUnauthorized: false } : false,
        max: 5,
        idleTimeoutMillis: 30000,
        connectionTimeoutMillis: 15000,
      });
    } else {
      const host = process.env.PGHOST ?? process.env.DB_SERVER ?? 'localhost';
      const port = Number(process.env.PGPORT ?? process.env.DB_PORT ?? 5432);
      const database = process.env.PGDATABASE ?? process.env.DB_DATABASE ?? 'postgres';
      const user = process.env.PGUSER ?? process.env.DB_USER ?? 'postgres';
      const password = process.env.PGPASSWORD ?? process.env.DB_PASSWORD ?? '';
      this.pool = new Pool({
        host,
        port,
        database,
        user,
        password,
        ssl: useSsl && host !== 'localhost' && host !== '127.0.0.1' ? { rejectUnauthorized: false } : false,
        max: 5,
        idleTimeoutMillis: 30000,
        connectionTimeoutMillis: 15000,
      });
    }

    await this.pool.query('SELECT 1');
    this.logger.log('Connected to PostgreSQL database');
  }

  request(): PgRequest {
    if (!this.pool) throw new Error('Database is not connected');
    return new PgRequest(this.pool);
  }

  async transaction<T>(fn: (req: (executor?: PoolClient) => PgRequest, client: PoolClient) => Promise<T>): Promise<T> {
    if (!this.pool) throw new Error('Database is not connected');
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const result = await fn((c = client) => new PgRequest(c), client);
      await client.query('COMMIT');
      return result;
    } catch (err) {
      await client.query('ROLLBACK').catch(() => undefined);
      throw err;
    } finally {
      client.release();
    }
  }

  async onModuleDestroy(): Promise<void> {
    if (this.pool) await this.pool.end();
  }
}
