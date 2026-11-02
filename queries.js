const sql = require('mssql');
const { schemas } = require('./schema');
function sqlType(spec) {
  switch (spec.kind) {
    case 'text': return sql.NVarChar(spec.length === 'MAX' ? sql.MAX : spec.length);
    case 'varchar': return sql.VarChar(spec.length === 'MAX' ? sql.MAX : spec.length);
    case 'money': return sql.Decimal(18, 2);
    case 'wholeMoney': return sql.Decimal(18, 0);
    case 'rate': return sql.Decimal(18, 8);
    case 'bit': return sql.Bit;
    case 'int': return sql.Int;
    case 'date': return sql.Date;
    case 'timestamp': return sql.DateTime;
    default: throw new Error('Unknown SQL type');
  }
}
function parameterValue(spec, value) {
  if (value == null) return null;
  if (spec.kind === 'date' || spec.kind === 'timestamp') {
    const parsed = new Date(spec.kind === 'date' ? `${value}T00:00:00Z` : value);
    if (Number.isNaN(parsed.getTime())) throw new Error(`Invalid ${spec.kind}: ${value}`);
    return parsed;
  }
  return value;
}
async function upsert(pool, entity, record) {
  const schema = schemas[entity];
  if (!schema) throw new Error(`Unsupported entity: ${entity}`);
  const names = schema.writeColumns || Object.keys(schema.columns);
  const request = pool.request();
  for (const name of names) {
    request.input(name, sqlType(schema.columns[name]), parameterValue(schema.columns[name], record[name]));
  }
  // Serializable key-range locks prevent concurrent inserts of the same QuickBooks ID.
  // The batch rolls back on every error, including truncation or conversion failures.
  await request.query(`SET XACT_ABORT ON;
BEGIN TRY
  BEGIN TRANSACTION;
  UPDATE dbo.[${schema.table}] WITH (UPDLOCK, HOLDLOCK)
  SET ${names.filter(name => name !== schema.key).map(name => `[${name}] = @${name}`).join(', ')}
  WHERE [${schema.key}] = @${schema.key};
  IF @@ROWCOUNT = 0
    INSERT INTO dbo.[${schema.table}] (${names.map(name => `[${name}]`).join(', ')})
    VALUES (${names.map(name => `@${name}`).join(', ')});
  COMMIT TRANSACTION;
END TRY
BEGIN CATCH
  IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
  THROW;
END CATCH;`);
}
module.exports = { upsert, sqlType, parameterValue };
