export interface SqlTypeMarker {
  readonly __gdsSqlType:
    | 'NVarChar'
    | 'VarChar'
    | 'BigInt'
    | 'Int'
    | 'SmallInt'
    | 'Bit'
    | 'DateTime2'
    | 'Date'
    | 'VarBinary'
    | 'Binary'
    | 'UniqueIdentifier';
  readonly length?: number | 'MAX';
}

const make =
  (kind: SqlTypeMarker['__gdsSqlType']) =>
  (length?: number | 'MAX'): SqlTypeMarker => ({ __gdsSqlType: kind, length });

export const NVarChar = make('NVarChar');
export const VarChar = make('VarChar');
export const BigInt: SqlTypeMarker = { __gdsSqlType: 'BigInt' };
export const Int: SqlTypeMarker = { __gdsSqlType: 'Int' };
export const SmallInt: SqlTypeMarker = { __gdsSqlType: 'SmallInt' };
export const Bit: SqlTypeMarker = { __gdsSqlType: 'Bit' };
export const DateTime2: SqlTypeMarker = { __gdsSqlType: 'DateTime2' };
export const Date: SqlTypeMarker = { __gdsSqlType: 'Date' };
export const VarBinary = make('VarBinary');
export const Binary = make('Binary');
export const UniqueIdentifier: SqlTypeMarker = { __gdsSqlType: 'UniqueIdentifier' };
export const MAX = 'MAX' as const;
