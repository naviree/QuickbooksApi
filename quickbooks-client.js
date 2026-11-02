require('dotenv').config();
const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');
const TOKEN_URL = 'https://oauth.platform.intuit.com/oauth2/v1/tokens/bearer';
class QuickBooksClient {
  constructor({ env = process.env, fetchImpl = fetch, sleep = ms => new Promise(resolve => setTimeout(resolve, ms)) } = {}) {
    this.env = env;
    this.fetch = fetchImpl;
    this.sleep = sleep;
    this.tokenFile = path.resolve(env.QB_TOKEN_FILE || path.join(__dirname, '.qb-tokens.json'));
    this.tokens = null;
    this.refreshing = null;
  }
  validate() {
    for (const key of ['QB_CLIENT_ID', 'QB_CLIENT_SECRET', 'QB_REALM_ID']) {
      if (!this.env[key]) throw new Error(`Configure ${key} in .env`);
    }
    if (!['sandbox', 'production'].includes(this.env.QB_ENVIRONMENT || 'sandbox')) throw new Error('Invalid QB_ENVIRONMENT');
  }
  async loadTokens() {
    if (this.tokens) return;
    try {
      const saved = JSON.parse(await fs.readFile(this.tokenFile, 'utf8'));
      if (saved.realmId !== this.env.QB_REALM_ID || saved.environment !== (this.env.QB_ENVIRONMENT || 'sandbox')) {
        throw new Error('Saved authorization belongs to a different company or environment');
      }
      this.tokens = saved;
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
      this.tokens = { refresh_token: this.env.QB_REFRESH_TOKEN };
    }
  }
  async saveTokens(data) {
    if (!data.access_token || !data.refresh_token || !Number.isFinite(Number(data.expires_in))) {
      throw new Error('QuickBooks returned an invalid token response');
    }
    const next = { access_token: data.access_token, refresh_token: data.refresh_token,
      expiresAt: Date.now() + Number(data.expires_in) * 1000,
      realmId: this.env.QB_REALM_ID, environment: this.env.QB_ENVIRONMENT || 'sandbox' };
    // Retain the rotated token in memory even if durable storage fails; surface the failure.
    this.tokens = next;
    const temporary = `${this.tokenFile}.${crypto.randomUUID()}.tmp`;
    try {
      await fs.writeFile(temporary, JSON.stringify(next), { mode: 0o600, flag: 'wx' });
      await fs.rename(temporary, this.tokenFile);
    } finally {
      await fs.rm(temporary, { force: true });
    }
  }
  async exchange(parameters) {
    const response = await this.fetch(TOKEN_URL, {
      method: 'POST', headers: { Authorization: `Basic ${Buffer.from(`${this.env.QB_CLIENT_ID}:${this.env.QB_CLIENT_SECRET}`).toString('base64')}`,
        'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
      body: new URLSearchParams(parameters).toString(), signal: AbortSignal.timeout(30000),
    });
    if (!response.ok) throw new Error(`QuickBooks authorization failed (HTTP ${response.status}); reconnect if authorization expired`);
    await this.saveTokens(await response.json());
    return this.tokens;
  }
  async accessToken(force = false) {
    this.validate();
    await this.loadTokens();
    if (this.refreshing) return (await this.refreshing).access_token;
    if (!force && this.tokens.access_token && this.tokens.expiresAt > Date.now() + 60000) return this.tokens.access_token;
    if (!this.tokens.refresh_token) throw new Error('Authorize QuickBooks at http://localhost:3000 first');
    this.refreshing = this.exchange({ grant_type: 'refresh_token', refresh_token: this.tokens.refresh_token });
    try { return (await this.refreshing).access_token; }
    finally { this.refreshing = null; }
  }
  async query(entity, startPosition = 1, pageSize = 1000) {
    if (!['Customer', 'Invoice', 'Payment'].includes(entity)) throw new Error('Unsupported entity');
    if (!Number.isInteger(startPosition) || startPosition < 1 || !Number.isInteger(pageSize) || pageSize < 1 || pageSize > 1000) {
      throw new Error('Invalid pagination');
    }
    const base = (this.env.QB_ENVIRONMENT || 'sandbox') === 'sandbox'
      ? 'https://sandbox-quickbooks.api.intuit.com' : 'https://quickbooks.api.intuit.com';
    const url = new URL(`${base}/v3/company/${encodeURIComponent(this.env.QB_REALM_ID)}/query`);
    const where = entity === 'Customer' ? ' WHERE Active IN (true, false)' : '';
    url.searchParams.set('query', `SELECT * FROM ${entity}${where} ORDERBY Id STARTPOSITION ${startPosition} MAXRESULTS ${pageSize}`);
    if (this.env.QB_MINOR_VERSION) url.searchParams.set('minorversion', this.env.QB_MINOR_VERSION);
    let refreshed = false;
    for (let attempt = 0; attempt < 5; attempt++) {
      const token = await this.accessToken();
      const response = await this.fetch(url, { headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' }, signal: AbortSignal.timeout(30000) });
      if (response.status === 401 && !refreshed) {
        await this.accessToken(true);
        refreshed = true;
        continue;
      }
      if ((response.status === 429 || response.status >= 500) && attempt < 4) {
        const retry = response.headers.get('retry-after');
        const seconds = retry && Number.isFinite(Number(retry)) ? Number(retry)
          : retry ? Math.max(0, (Date.parse(retry) - Date.now()) / 1000) : 2 ** attempt;
        await this.sleep(Math.min(60000, Math.max(1000, (Number.isFinite(seconds) ? seconds : 2 ** attempt) * 1000)));
        continue;
      }
      if (!response.ok) throw new Error(`QuickBooks ${entity} query failed (HTTP ${response.status})`);
      const body = await response.json();
      if (body.Fault || !body.QueryResponse || typeof body.QueryResponse !== 'object') throw new Error(`Invalid QuickBooks ${entity} response`);
      const rows = body.QueryResponse[entity] ?? [];
      if (!Array.isArray(rows)) throw new Error(`Invalid QuickBooks ${entity} records`);
      return rows;
    }
    throw new Error(`QuickBooks ${entity} retry limit exceeded`);
  }
}
module.exports = { QuickBooksClient };
