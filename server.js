require('dotenv').config();
const express = require('express');
const crypto = require('node:crypto');
const path = require('node:path');
const { QuickBooksClient } = require('./quickbooks-client');
function createApp(client = new QuickBooksClient()) {
  const app = express();
  const states = new Map();
  app.use((req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
  app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));
  app.get('/authUri', (req, res) => {
    try {
      client.validate();
      for (const [key, expires] of states) if (expires < Date.now()) states.delete(key);
      const state = crypto.randomBytes(32).toString('hex');
      states.set(state, Date.now() + 10 * 60000);
      res.cookie('qb_oauth_state', state, { httpOnly: true, sameSite: 'lax', maxAge: 10 * 60000,
        secure: (client.env.QB_REDIRECT_URI || '').startsWith('https:') });
      const url = new URL('https://appcenter.intuit.com/connect/oauth2');
      url.search = new URLSearchParams({ client_id: client.env.QB_CLIENT_ID,
        redirect_uri: client.env.QB_REDIRECT_URI || 'http://localhost:3000/callback',
        response_type: 'code', scope: 'com.intuit.quickbooks.accounting', state }).toString();
      res.redirect(url.toString());
    } catch (error) { res.status(400).send(error.message); }
  });
  app.get('/callback', async (req, res) => {
    const { state, code, realmId } = req.query;
    const cookie = (req.headers.cookie || '').split(';').map(part => part.trim()).find(part => part.startsWith('qb_oauth_state='))?.slice('qb_oauth_state='.length);
    if (typeof state !== 'string' || !states.has(state) || states.get(state) < Date.now() || cookie !== state) {
      return res.status(400).send('Invalid or expired OAuth state. Start authorization again.');
    }
    states.delete(state);
    res.clearCookie('qb_oauth_state');
    if (req.query.error || typeof code !== 'string') return res.status(400).send('QuickBooks authorization was declined or incomplete.');
    if (realmId !== client.env.QB_REALM_ID) return res.status(400).send('Company does not match QB_REALM_ID. Check configuration and reconnect.');
    try {
      await client.exchange({ grant_type: 'authorization_code', code,
        redirect_uri: client.env.QB_REDIRECT_URI || 'http://localhost:3000/callback' });
      res.send('QuickBooks connected. You can close this page and run npm run sync.');
    } catch { res.status(502).send('Authorization failed. Check configuration and reconnect.'); }
  });
  return app;
}
if (require.main === module) {
  const port = Number(process.env.PORT || 3000);
  createApp().listen(port, '127.0.0.1', () => console.log(`QuickBooks authorization: http://localhost:${port}`));
}
module.exports = { createApp };
