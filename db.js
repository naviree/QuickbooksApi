require('dotenv').config();
const sql = require('mssql');
let poolPromise;
function getPool() {
  if (!poolPromise) {
    for (const name of ['DB_HOST', 'DB_NAME', 'DB_USER', 'DB_PASSWORD']) {
      if (!process.env[name] || process.env[name].startsWith('your-')) throw new Error(`Configure ${name} in .env`);
    }
    const port = Number(process.env.DB_PORT || 1433);
    if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid DB_PORT');
    const pool = new sql.ConnectionPool({
      user: process.env.DB_USER, password: process.env.DB_PASSWORD,
      server: process.env.DB_HOST, database: process.env.DB_NAME, port,
      options: { encrypt: process.env.DB_ENCRYPT !== 'false',
        trustServerCertificate: process.env.DB_TRUST_SERVER_CERT === 'true' },
    });
    poolPromise = pool.connect().catch(error => { poolPromise = undefined; throw error; });
  }
  return poolPromise;
}
async function closeDB() {
  if (!poolPromise) return;
  const pending = poolPromise;
  poolPromise = undefined;
  const pool = await pending;
  await pool.close();
}
const dbService = {};
for (const entity of ['Customer', 'Invoice', 'Payment']) {
  dbService[`process${entity}`] = async record => {
    const { upsert } = require('./queries');
    await upsert(await getPool(), entity, record);
    return true;
  };
}
dbService.allDataAdded = async message => {
  const pool = await getPool();
  await pool.request().input('message', sql.NVarChar(sql.MAX), message).query(
    'INSERT INTO dbo.JNGrease_QuickBooksSyncLog (LastUpdateDate, LogMessage) VALUES (SYSUTCDATETIME(), @message)');
  return true;
};
module.exports = { getPool, connectDB: getPool, closeDB, dbService };
