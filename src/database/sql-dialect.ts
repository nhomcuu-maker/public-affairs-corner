export type DbEngine = 'postgres' | 'mssql';

export interface SqlDialect {
  readonly engine: DbEngine;
  readonly isPg: boolean;
  readonly now: string;
  readonly vnDate: string;
  readonly boolTrue: string;
  readonly boolFalse: string;
  readonly like: string;
  readonly updlock: string;
  readonly forUpdate: string;
  readonly top1Head: string;
  readonly limit1Tail: string;
  topHead(n: number): string;
  limitTail(n: number): string;
  paginate(offsetParam: string, sizeParam: string): string;
  intervalMinusMinutes(minutes: number): string;
  intervalPlusDays(days: number): string;
  hex64(col: string): string;
  sha256Utf8(param: string): string;
  castTimestamptz(param: string): string;
  nullTimestamptz(): string;
  lateralOne(alias: string, innerSelectWithoutLimitOrTop1: string, leftJoin?: boolean): string;
  tbl(name: string): string;
}

export function getDialect(engine: DbEngine): SqlDialect {
  const isPg = engine === 'postgres';
  return {
    engine,
    isPg,
    now: isPg ? 'NOW()' : 'SYSUTCDATETIME()',
    vnDate: isPg
      ? "(NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::DATE"
      : 'CONVERT(date, DATEADD(hour, 7, SYSUTCDATETIME()))',
    boolTrue: isPg ? 'TRUE' : '1',
    boolFalse: isPg ? 'FALSE' : '0',
    like: isPg ? 'ILIKE' : 'LIKE',
    updlock: isPg ? '' : 'WITH (UPDLOCK, HOLDLOCK)',
    forUpdate: isPg ? 'FOR UPDATE' : '',
    top1Head: isPg ? '' : 'TOP (1)',
    limit1Tail: isPg ? 'LIMIT 1' : '',
    topHead: (n: number) => (isPg ? '' : `TOP (${n})`),
    limitTail: (n: number) => (isPg ? `LIMIT ${n}` : ''),
    paginate: (offsetParam: string, sizeParam: string) =>
      isPg
        ? `LIMIT ${sizeParam} OFFSET ${offsetParam}`
        : `OFFSET ${offsetParam} ROWS FETCH NEXT ${sizeParam} ROWS ONLY`,
    intervalMinusMinutes: (minutes: number) =>
      isPg ? `NOW() - INTERVAL '${minutes} minutes'` : `DATEADD(MINUTE, -${minutes}, SYSUTCDATETIME())`,
    intervalPlusDays: (days: number) =>
      isPg ? `NOW() + INTERVAL '${days} days'` : `DATEADD(day, ${days}, SYSUTCDATETIME())`,
    hex64: (col: string) => (isPg ? `UPPER(ENCODE(${col}, 'hex'))` : `CONVERT(VARCHAR(64), ${col}, 2)`),
    sha256Utf8: (param: string) =>
      isPg
        ? `digest(convert_to(${param}, 'UTF8'), 'sha256')`
        : `HASHBYTES('SHA2_256', CONVERT(VARBINARY(MAX), ${param}))`,
    castTimestamptz: (param: string) => (isPg ? `${param}::TIMESTAMPTZ` : `CONVERT(DATETIME2(3), ${param})`),
    nullTimestamptz: () => (isPg ? 'NULL::timestamptz' : 'NULL'),
    lateralOne: (alias: string, innerBody: string, leftJoin = true) =>
      isPg
        ? `${leftJoin ? 'LEFT ' : ''}JOIN LATERAL (${innerBody} LIMIT 1) AS ${alias} ON TRUE`
        : `${leftJoin ? 'OUTER' : 'CROSS'} APPLY (${innerBody.replace(/^\s*SELECT\b/i, 'SELECT TOP (1)')}) AS ${alias}`,
    tbl: (name: string) => (isPg ? name : `dbo.${name === 'domain' || name === 'source' || name === 'role' ? `[${name}]` : name}`),
  };
}
