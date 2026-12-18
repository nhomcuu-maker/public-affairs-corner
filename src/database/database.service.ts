import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import * as mssql from 'mssql';
import { Pool, PoolClient, QueryResult } from 'pg';
import { SqlTypeMarker } from './db-types';
import { DbEngine, getDialect, SqlDialect } from './sql-dialect';

export interface DbQueryResult<T = Record<string, unknown>> {
  recordset: T[];
  rowsAffected: number[];
}

export interface DbRequest {
  input(name: string, typeOrValue: unknown, maybeValue?: unknown): this;
  query<T = Record<string, unknown>>(sqlText: string): Promise<DbQueryResult<T>>;
}

type PgQueryExecutor = {
  query: (text: string, values?: unknown[]) => Promise<QueryResult<Record<string, unknown>>>;
};

export function resolveDbEngine(env: NodeJS.ProcessEnv = process.env): DbEngine {
  const raw = env.DB_ENGINE?.trim().toLowerCase();
  if (raw) {
    if (raw === 'postgres' || raw === 'pg' || raw === 'postgresql') return 'postgres';
    if (raw === 'mssql' || raw === 'sqlserver' || raw === 'sql') return 'mssql';
    throw new Error(`DB_ENGINE must be 'postgres' or 'mssql', received '${env.DB_ENGINE}'`);
  }
  return env.DATABASE_URL?.trim() ? 'postgres' : 'mssql';
}

export function bindNamedParams(sqlText: string, params: Map<string, unknown>): { text: string; values: unknown[] } {
  const values: unknown[] = [];
  const indexByName = new Map<string, number>();
  let out = '';
  let i = 0;
  const n = sqlText.length;

  while (i < n) {
    const ch = sqlText[i];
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
    if (ch === '-' && i + 1 < n && sqlText[i + 1] === '-') {
      while (i < n && sqlText[i] !== '\n') {
        out += sqlText[i];
        i += 1;
      }
      continue;
    }
    if (ch === '@' && i + 1 < n && /[A-Za-z_]/.test(sqlText[i + 1])) {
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

export class PgRequest implements DbRequest {
  private readonly params = new Map<string, unknown>();

  constructor(private readonly executor: PgQueryExecutor) {}

  input(name: string, typeOrValue: unknown, maybeValue?: unknown): this {
    const val = arguments.length >= 3 ? maybeValue : typeOrValue;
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

export function toMssqlType(marker: unknown): mssql.ISqlType | undefined {
  if (!marker || typeof marker !== 'object' || !('__gdsSqlType' in marker)) return undefined;
  const m = marker as SqlTypeMarker;
  switch (m.__gdsSqlType) {
    case 'NVarChar':
      return m.length === 'MAX' ? mssql.NVarChar(mssql.MAX) : mssql.NVarChar(m.length);
    case 'VarChar':
      return m.length === 'MAX' ? mssql.VarChar(mssql.MAX) : mssql.VarChar(m.length);
    case 'VarBinary':
      return m.length === 'MAX' ? mssql.VarBinary(mssql.MAX) : mssql.VarBinary(m.length);
    case 'Binary':
      return mssql.Binary();
    case 'BigInt':
      return mssql.BigInt();
    case 'Int':
      return mssql.Int();
    case 'SmallInt':
      return mssql.SmallInt();
    case 'Bit':
      return mssql.Bit();
    case 'DateTime2':
      return mssql.DateTime2();
    case 'Date':
      return mssql.Date();
    case 'UniqueIdentifier':
      return mssql.UniqueIdentifier();
    default:
      return undefined;
  }
}

export class MssqlRequest implements DbRequest {
  constructor(private readonly inner: mssql.Request) {}

  input(name: string, typeOrValue: unknown, maybeValue?: unknown): this {
    if (arguments.length >= 3) {
      const val = maybeValue === undefined ? null : maybeValue;
      const mapped = toMssqlType(typeOrValue);
      if (mapped) {
        this.inner.input(name, mapped, val);
      } else {
        this.inner.input(name, val);
      }
    } else {
      this.inner.input(name, typeOrValue === undefined ? null : typeOrValue);
    }
    return this;
  }

  async query<T = Record<string, unknown>>(sqlText: string): Promise<DbQueryResult<T>> {
    const res = await this.inner.query(sqlText);
    return {
      recordset: (res.recordset ?? []) as T[],
      rowsAffected: res.rowsAffected ?? [0],
    };
  }
}

@Injectable()
export class DatabaseService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(DatabaseService.name);
  readonly engine: DbEngine;
  readonly dialect: SqlDialect;
  private pgPool: Pool | null = null;
  private mssqlPool: mssql.ConnectionPool | null = null;

  constructor() {
    this.engine = resolveDbEngine();
    this.dialect = getDialect(this.engine);
  }

  async onModuleInit(): Promise<void> {
    if (this.engine === 'postgres') {
      await this.initPostgres();
    } else {
      await this.initMssql();
    }
  }

  private async initPostgres(): Promise<void> {
    const connectionString = process.env.DATABASE_URL?.trim();
    const useSsl = process.env.PGSSL !== 'false';
    const pgSslCa = process.env.PGSSL_CA?.replace(/\\n/g, '\n');
    if (useSsl && !pgSslCa && process.env.NODE_ENV === 'production') {
      this.logger.warn('PGSSL_CA chưa đặt: kết nối có mã hóa nhưng không kiểm chứng máy chủ CSDL.');
    }
    const sslConfig = useSsl
      ? (pgSslCa ? { ca: pgSslCa, rejectUnauthorized: true } : { rejectUnauthorized: false })
      : false;

    if (connectionString) {
      this.pgPool = new Pool({
        connectionString,
        ssl: sslConfig,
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
      this.pgPool = new Pool({
        host,
        port,
        database,
        user,
        password,
        ssl: useSsl && host !== 'localhost' && host !== '127.0.0.1' ? sslConfig : false,
        max: 5,
        idleTimeoutMillis: 30000,
        connectionTimeoutMillis: 15000,
      });
    }

    await this.pgPool.query('SELECT 1');
    this.logger.log('Connected to PostgreSQL database');
  }

  private async initMssql(): Promise<void> {
    const mode = process.env.DB_AUTH_MODE ?? 'windows';
    const server = process.env.DB_SERVER ?? 'localhost';
    const database = process.env.DB_DATABASE ?? 'GocDanSinh';
    if (!['GocDanSinh', 'GocDanSinh_Demo'].includes(database)) {
      throw new Error(`This package expects DB_DATABASE=GocDanSinh or GocDanSinh_Demo, received ${database}. Check .env.`);
    }
    const encrypt = process.env.DB_ENCRYPT !== 'false';
    const trustCertificate = process.env.DB_TRUST_CERT === 'true';

    if (mode === 'windows') {
      let native: typeof mssql;
      try {
        native = require('mssql/msnodesqlv8') as typeof mssql;
      } catch {
        throw new Error('Windows auth requires msnodesqlv8. See README.md.');
      }
      const odbcDriver = process.env.DB_ODBC_DRIVER ?? 'ODBC Driver 17 for SQL Server';
      if (!/^ODBC Driver (17|18) for SQL Server$/.test(odbcDriver)) {
        throw new Error('DB_ODBC_DRIVER must name ODBC Driver 17 or 18 for SQL Server');
      }
      const connectionString =
        [
          `Driver={${odbcDriver}}`,
          `Server=${server}`,
          `Database=${database}`,
          'Trusted_Connection=Yes',
          `Encrypt=${encrypt ? 'Yes' : 'No'}`,
          `TrustServerCertificate=${trustCertificate ? 'Yes' : 'No'}`,
        ].join(';') + ';';
      this.mssqlPool = await new native.ConnectionPool({
        server,
        database,
        connectionString,
        options: { trustedConnection: true },
        pool: { max: 5, min: 0, idleTimeoutMillis: 30000 },
        connectionTimeout: 15000,
        requestTimeout: 15000,
      } as mssql.config).connect();
    } else if (mode === 'sql') {
      if (!process.env.DB_USER || !process.env.DB_PASSWORD) {
        throw new Error('DB_USER and DB_PASSWORD are required in SQL auth mode');
      }
      const port = Number(process.env.DB_PORT ?? 1433);
      if (!Number.isInteger(port) || port < 1 || port > 65535) {
        throw new Error('DB_PORT is invalid');
      }
      this.mssqlPool = await new mssql.ConnectionPool({
        server,
        database,
        port,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        options: { encrypt, trustServerCertificate: trustCertificate },
        pool: { max: 5, min: 0, idleTimeoutMillis: 30000 },
        connectionTimeout: 15000,
        requestTimeout: 15000,
      }).connect();
    } else {
      throw new Error('DB_AUTH_MODE must be windows or sql');
    }
    this.logger.log(`Connected to SQL Server database ${database}`);
  }

  request(): DbRequest {
    if (this.engine === 'postgres') {
      if (!this.pgPool) throw new Error('PostgreSQL database is not connected');
      return new PgRequest(this.pgPool);
    }
    if (!this.mssqlPool?.connected) throw new Error('SQL Server database is not connected');
    return new MssqlRequest(this.mssqlPool.request());
  }

  async transaction<T>(fn: (req: () => DbRequest) => Promise<T>): Promise<T> {
    if (this.engine === 'postgres') {
      if (!this.pgPool) throw new Error('PostgreSQL database is not connected');
      const client: PoolClient = await this.pgPool.connect();
      try {
        await client.query('BEGIN');
        const result = await fn(() => new PgRequest(client));
        await client.query('COMMIT');
        return result;
      } catch (err) {
        await client.query('ROLLBACK').catch(() => undefined);
        throw err;
      } finally {
        client.release();
      }
    }

    if (!this.mssqlPool?.connected) throw new Error('SQL Server database is not connected');
    const tx = this.mssqlPool.transaction();
    await tx.begin();
    try {
      const result = await fn(() => new MssqlRequest(tx.request()));
      await tx.commit();
      return result;
    } catch (err) {
      await tx.rollback().catch(() => undefined);
      throw err;
    }
  }

  async onModuleDestroy(): Promise<void> {
    if (this.pgPool) await this.pgPool.end();
    if (this.mssqlPool) await this.mssqlPool.close();
  }
}
