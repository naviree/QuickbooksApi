require('dotenv').config();
const { mapEntity } = require('./mappings');
const { QuickBooksClient } = require('./quickbooks-client');
const DB = require('./db');
async function sync({ client = new QuickBooksClient(), db = DB, pageSize = 1000 } = {}) {
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 1000) throw new Error('Invalid page size');
  await db.connectDB();
  const counts = {};
  try {
    for (const entity of ['Customer', 'Invoice', 'Payment']) {
      counts[entity] = 0;
      for (let start = 1; ; start += pageSize) {
        const rows = await client.query(entity, start, pageSize);
        for (const source of rows) {
          const ok = await db.dbService[`process${entity}`](mapEntity(entity, source));
          if (ok !== true) throw new Error(`${entity} ${source.Id} could not be saved`);
          counts[entity]++;
        }
        if (rows.length < pageSize) break;
      }
    }
    if (typeof db.dbService.refreshInvoicePaidStatus === 'function') {
      const refreshed = await db.dbService.refreshInvoicePaidStatus();
      if (refreshed !== true) throw new Error('Could not refresh invoice paid status');
    }
    if (typeof db.dbService.refreshPaymentRelatedInvoiceData === 'function') {
      const refreshed = await db.dbService.refreshPaymentRelatedInvoiceData();
      if (refreshed !== true) throw new Error('Could not refresh payment related invoice data');
    }
    const logged = await db.dbService.allDataAdded(`Sync completed successfully. ${JSON.stringify(counts)}`);
    if (logged !== true) throw new Error('Could not write sync completion log');
    return counts;
  } catch (error) {
    try { await db.dbService.allDataAdded(`Sync failed; partial progress: ${JSON.stringify(counts)}. ${error.message}`); }
    catch { /* Preserve the original sync error if SQL is unavailable. */ }
    throw error;
  }
}
async function main() {
  try { console.log('Sync completed:', await sync()); }
  catch (error) { console.error('Sync failed:', error.message); process.exitCode = 1; }
  finally { await DB.closeDB(); }
}
if (require.main === module) main();
module.exports = { sync };
