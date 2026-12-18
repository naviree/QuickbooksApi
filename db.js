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
dbService.refreshInvoicePaidStatus = async () => {
  const pool = await getPool();
  await pool.request().query(`
    UPDATE invoice
    SET IsPaid = CASE
      WHEN COALESCE(invoice.InvoiceBalance,
        invoice.InvoiceTotal - COALESCE(payments.AppliedAmount, 0)) <= 0 THEN 1
      ELSE 0
    END
    FROM dbo.JNGrease_QuickBooksInvoices AS invoice
    OUTER APPLY (
      SELECT SUM(COALESCE(payment.RelatedAmount, payment.PaymentTotal)) AS AppliedAmount
      FROM dbo.JNGrease_QuickBooksPayments AS payment
      WHERE payment.RelatedTransactionID = invoice.TransactionId
        AND payment.RelatedTransactionType = 'Invoice'
    ) AS payments
    WHERE invoice.IsPaid IS NULL;
  `);
  return true;
};
dbService.refreshPaymentRelatedInvoiceData = async () => {
  const pool = await getPool();
  await pool.request().query(`
    UPDATE payment
    SET
      RelatedTransactionDate = COALESCE(invoice.QBTransactionDate, payment.RelatedTransactionDate),
      RelatedBalance = COALESCE(invoice.InvoiceBalance,
        invoice.InvoiceTotal - COALESCE(payments.AppliedAmount, 0), payment.RelatedBalance)
    FROM dbo.JNGrease_QuickBooksPayments AS payment
    INNER JOIN dbo.JNGrease_QuickBooksInvoices AS invoice
      ON invoice.TransactionId = payment.RelatedTransactionID
    OUTER APPLY (
      SELECT SUM(COALESCE(applied.RelatedAmount, applied.PaymentTotal)) AS AppliedAmount
      FROM dbo.JNGrease_QuickBooksPayments AS applied
      WHERE applied.RelatedTransactionID = invoice.TransactionId
        AND applied.RelatedTransactionType = 'Invoice'
    ) AS payments
    WHERE payment.RelatedTransactionType = 'Invoice';
  `);
  return true;
};
module.exports = { getPool, connectDB: getPool, closeDB, dbService };
