// Lightweight SQL type marker shim for PostgreSQL adapter compatibility.
// Preserves `.input(name, sql.NVarChar(...), val)` call signatures across services.
const marker = (_len?: unknown) => ({});

export const NVarChar = marker;
export const VarChar = marker;
export const BigInt = marker();
export const Int = marker();
export const SmallInt = marker();
export const Bit = marker();
export const DateTime2 = marker();
export const Date = marker();
export const VarBinary = marker;
export const Binary = marker;
export const UniqueIdentifier = marker();
export const MAX = 'MAX';
