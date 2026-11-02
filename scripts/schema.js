const fs = require('node:fs');
const path = require('node:path');
const { schemas } = require('../schema');
function declaration(spec) {
  return { text: `NVARCHAR(${spec.length})`, varchar: `VARCHAR(${spec.length})`,
    money: 'DECIMAL(18,2)', wholeMoney: 'DECIMAL(18,0)', rate: 'DECIMAL(18,8)',
    bit: 'BIT', int: 'INT', timestamp: 'DATETIME', date: 'DATE' }[spec.kind];
}
function generate() {
  const statements = [
    '-- Run against the intended database after reviewing a backup. No rows are deleted.',
    '-- Existing columns are preserved; review their types/lengths before syncing.',
    '-- Tables ending in _2 from the old sample are not used or modified.',
    'SET XACT_ABORT ON;\nBEGIN TRANSACTION;',
  ];
  for (const schema of Object.values(schemas)) {
    statements.push(`IF OBJECT_ID(N'dbo.${schema.table}', N'U') IS NULL\nBEGIN\n  CREATE TABLE dbo.[${schema.table}] (\n${Object.entries(schema.columns).map(([name, spec]) => `    [${name}] ${declaration(spec)} ${name === schema.key ? 'NOT NULL PRIMARY KEY' : 'NULL'}`).join(',\n')}\n  );\nEND;`);
    for (const [name, spec] of Object.entries(schema.columns)) {
      if (name === schema.key) continue;
      statements.push(`IF COL_LENGTH(N'dbo.${schema.table}', N'${name}') IS NULL\n  ALTER TABLE dbo.[${schema.table}] ADD [${name}] ${declaration(spec)} NULL;`);
    }
  }
  statements.push(`IF OBJECT_ID(N'dbo.JNGrease_QuickBooksSyncLog', N'U') IS NULL
  CREATE TABLE dbo.JNGrease_QuickBooksSyncLog (
    SyncLogID BIGINT IDENTITY PRIMARY KEY,
    LastUpdateDate DATETIME2(3) NOT NULL,
    LogMessage NVARCHAR(MAX) NULL
  );`);
  statements.push('COMMIT TRANSACTION;\n');
  return statements.join('\n\n');
}
if (require.main === module) {
  fs.writeFileSync(path.join(__dirname, '..', 'sqlQueries', 'setup.sql'), generate());
  console.log('Generated sqlQueries/setup.sql');
}
module.exports = { generate };
