const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { mapEntity } = require('../mappings');
const { sync } = require('../index');
const { upsert } = require('../queries');
const { QuickBooksClient } = require('../quickbooks-client');
const { createApp } = require('../server');
const { generate } = require('../scripts/schema');
const response = (body, status = 200, headers = {}) => new Response(JSON.stringify(body), { status, headers });
const config = file => ({ QB_CLIENT_ID: 'client', QB_CLIENT_SECRET: 'secret', QB_REALM_ID: 'company',
  QB_ENVIRONMENT: 'sandbox', QB_REFRESH_TOKEN: 'initial', QB_TOKEN_FILE: file });
async function tempClient(t, fetchImpl, extra = {}) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'qb-test-'));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  return new QuickBooksClient({ env: config(path.join(dir, 'tokens.json')), fetchImpl, ...extra });
}
test('customer maps values to the available customer columns', () => {
  const source = { Id: '1', DisplayName: 'Renée', Active: false, Balance: 0, BalanceWithJobs: 0,
    BillAddr: { Line3: 'Third', CountrySubDivisionCode: 'CA', Country: 'US' },
    MetaData: { CreateTime: '2025-01-02T12:00:00-08:00' }, Unexpected: { preserved: true } };
  const mapped = mapEntity('Customer', source);
  assert.equal(mapped.CustomerName, 'Renée');
  assert.equal(mapped.Customer_Is_Active, false);
  assert.equal(mapped.Balance, 0);
  assert.equal(mapped.Billing_State, 'CA');
  assert.equal(mapped.Billing_Address_1, null);
  assert.equal(mapped.Telephone, null);
});
test('invoice maps actual casing, document number, zero balance, and custom fields', () => {
  const source = { Id: '2', SalesTermRef: { name: 'Net 30', value: '3' },
    CustomerMemo: { value: 'Thank you' }, TotalAmt: 0, Balance: 0, DocNumber: 'INV-1',
    CustomField: [{ Name: 'Work Order', StringValue: 'WO-2' }], Line: [{ Amount: 0 }] };
  const mapped = mapEntity('Invoice', source);
  assert.equal(mapped.InvoiceTerms, 'Net 30');
  assert.equal(mapped.Description, 'Thank you');
  assert.equal(mapped.InvoiceNumber, 'INV-1');
  assert.equal(mapped.InvoiceBalance, 0);
  assert.equal(mapped.InvoiceTotal, 0);
  assert.equal(mapped.WorkOrder, 'WO-2');
  assert.equal(mapped.IsPaid, true);
});
test('payment maps its first linked transaction into the related columns', () => {
  const mapped = mapEntity('Payment', { Id: '3', TotalAmt: 30, UnappliedAmt: 0,
    Line: [{ Amount: 10, LinkedTxn: [{ TxnId: '1', TxnType: 'Invoice' }, { TxnId: '2', TxnType: 'Invoice' }] },
      { Amount: 20, LinkedTxn: [{ TxnId: '4', TxnType: 'Invoice' }] }] });
  assert.equal(mapped.RelatedTransactionID, '1');
  assert.equal(mapped.RelatedTransactionType, 'Invoice');
  assert.equal(mapped.RelatedAmount, 10);
});
test('missing ID is rejected; absent metadata and optional collections are accepted', () => {
  assert.throws(() => mapEntity('Customer', {}), /missing Id/);
  assert.equal(mapEntity('Invoice', { Id: '1' }).QBTimeCreated, null);
  assert.equal(mapEntity('Payment', { Id: '1' }).RelatedTransactionID, null);
});
function fakeDB(overrides = {}) {
  const saved = [], logs = [];
  return { saved, logs, connectDB: async () => {}, dbService: {
    ...Object.fromEntries(['Customer', 'Invoice', 'Payment'].map(entity => [`process${entity}`, async row => { saved.push([entity, row]); return true; }])),
    allDataAdded: async message => { logs.push(message); return true; }, ...overrides,
  } };
}
test('sync paginates full pages, handles empty entities, and imports in dependency order', async () => {
  const db = fakeDB(), calls = [];
  const counts = await sync({ db, pageSize: 2, client: { query: async (entity, start) => {
    calls.push([entity, start]);
    return entity === 'Customer' && start === 1 ? [{ Id: '1' }, { Id: '2' }] : [];
  } } });
  assert.deepEqual(counts, { Customer: 2, Invoice: 0, Payment: 0 });
  assert.deepEqual(calls, [['Customer', 1], ['Customer', 3], ['Invoice', 1], ['Payment', 1]]);
  assert.equal(db.logs.length, 1);
  assert.match(db.logs[0], /successfully/);
});
test('SQL failure propagates and never produces success log', async () => {
  const db = fakeDB({ processCustomer: async () => { throw new Error('SQL unavailable'); } });
  await assert.rejects(sync({ db, client: { query: async () => [{ Id: '1' }] } }), /SQL unavailable/);
  assert.equal(db.logs.length, 1);
  assert.match(db.logs[0], /Sync failed/);
});
test('false persistence results and API faults fail the sync', async () => {
  await assert.rejects(sync({ db: fakeDB({ processCustomer: async () => false }),
    client: { query: async () => [{ Id: '1' }] } }), /could not be saved/);
  await assert.rejects(sync({ db: fakeDB(), client: { query: async () => { throw new Error('API fault'); } } }), /API fault/);
});
test('upsert binds Unicode, money, false and UTC dates, locks keys and rolls back errors', async () => {
  let batch;
  const values = {};
  const request = { input(name, type, value) { values[name] = value; return this; }, async query(text) { batch = text; } };
  await upsert({ request: () => request }, 'Customer', mapEntity('Customer', { Id: '1', DisplayName: "O'Brien", Active: false, Balance: 0,
    MetaData: { CreateTime: '2025-01-02T12:00:00-08:00' } }));
  assert.equal(values.CustomerName, "O'Brien");
  assert.equal(values.Customer_Is_Active, false);
  assert.equal(values.Balance, 0);
  assert.equal(values.QBTimeCreated.toISOString(), '2025-01-02T20:00:00.000Z');
  assert.match(batch, /UPDLOCK, HOLDLOCK/);
  assert.match(batch, /IF @@ROWCOUNT = 0/);
  assert.match(batch, /ROLLBACK TRANSACTION/);
  assert.ok(!batch.includes("O'Brien"));
  await assert.rejects(upsert({ request: () => request }, 'Invoice', mapEntity('Invoice', { Id: '2', TxnDate: 'invalid' })), /Invalid date/);
});
test('token refresh rotates durable tokens, caches access tokens, and uses latest token on restart', async t => {
  const bodies = [];
  const client = await tempClient(t, async (url, options) => {
    bodies.push(new URLSearchParams(options.body).get('refresh_token'));
    return response({ access_token: 'access', refresh_token: 'rotated', expires_in: 3600 });
  });
  assert.equal(await client.accessToken(), 'access');
  await client.accessToken();
  assert.equal(bodies.length, 1);
  const saved = JSON.parse(await fs.readFile(client.tokenFile, 'utf8'));
  assert.equal(saved.refresh_token, 'rotated');
  const restarted = new QuickBooksClient({ env: client.env, fetchImpl: client.fetch });
  await restarted.accessToken(true);
  assert.deepEqual(bodies, ['initial', 'rotated']);
});
test('concurrent access requests share a single token refresh', async t => {
  let refreshes = 0;
  const client = await tempClient(t, async () => {
    refreshes++;
    await new Promise(resolve => setTimeout(resolve, 10));
    return response({ access_token: 'a', refresh_token: 'r', expires_in: 3600 });
  });
  await Promise.all([client.accessToken(), client.accessToken(), client.accessToken()]);
  assert.equal(refreshes, 1);
});
test('query includes inactive customers and pagination, retries throttling and 401', async t => {
  const calls = [], delays = [];
  let queries = 0, refreshes = 0;
  const client = await tempClient(t, async (url, options) => {
    if (String(url).includes('/tokens/')) {
      refreshes++;
      return response({ access_token: `a${refreshes}`, refresh_token: 'r', expires_in: 3600 });
    }
    calls.push({ url: new URL(url), authorization: options.headers.Authorization });
    queries++;
    if (queries === 1) return response({}, 401);
    if (queries === 2) return response({}, 429, { 'retry-after': '2' });
    return response({ QueryResponse: { Customer: [{ Id: '1' }] } });
  }, { sleep: async ms => delays.push(ms) });
  assert.deepEqual(await client.query('Customer', 1001, 1000), [{ Id: '1' }]);
  assert.match(calls[0].url.searchParams.get('query'), /Active IN \(true, false\).*STARTPOSITION 1001 MAXRESULTS 1000/);
  assert.equal(calls[2].authorization, 'Bearer a2');
  assert.equal(refreshes, 2);
  assert.deepEqual(delays, [2000]);
});
test('query rejects fault payloads and bounds retries', async t => {
  const client = await tempClient(t, async () => response({ Fault: {} }));
  client.tokens = { access_token: 'a', expiresAt: Date.now() + 3600000 };
  await assert.rejects(client.query('Invoice'), /Invalid QuickBooks/);
  let calls = 0;
  client.fetch = async () => { calls++; return response({}, 503); };
  client.sleep = async () => {};
  await assert.rejects(client.query('Payment'), /HTTP 503/);
  assert.equal(calls, 5);
});
test('saved tokens cannot silently switch company', async t => {
  const client = await tempClient(t, async () => { throw new Error('must not fetch'); });
  await fs.writeFile(client.tokenFile, JSON.stringify({ realmId: 'other', environment: 'sandbox' }));
  await assert.rejects(client.accessToken(), /different company/);
  await assert.rejects(client.accessToken(), /different company/);
});
test('OAuth validates browser state and company, awaits exchange, exposes no tokens', async t => {
  const client = { env: config('unused'), validate() {}, async exchange() { return { access_token: 'secret-access' }; } };
  const server = createApp(client).listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const base = `http://127.0.0.1:${server.address().port}`;
  const auth = await fetch(`${base}/authUri`, { redirect: 'manual' });
  const state = new URL(auth.headers.get('location')).searchParams.get('state');
  const cookie = auth.headers.get('set-cookie').split(';')[0];
  assert.equal((await fetch(`${base}/callback?state=${state}&code=c&realmId=company`)).status, 400);
  assert.equal((await fetch(`${base}/callback?state=${state}&code=c&realmId=company`, { headers: { cookie } })).status, 200);
  assert.equal((await fetch(`${base}/callback?state=${state}&code=c&realmId=company`, { headers: { cookie } })).status, 400);
  assert.equal((await fetch(`${base}/retrieveToken`)).status, 404);
});
test('checked-in SQL matches schema and contains all mapped columns', async () => {
  assert.equal(await fs.readFile(path.join(__dirname, '..', 'sqlQueries', 'setup.sql'), 'utf8'), generate());
  assert.ok(!generate().includes('DROP TABLE'));
});
