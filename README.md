# QuickBooks to SQL Server

This app copies customers, invoices, and payments from one QuickBooks company into SQL Server. Run it separately for each company and environment.

## First-time setup

1. Install Node.js 22 or newer, then run `npm ci`.
2. Copy `.env.example` to `.env`. Add your Intuit app details, company ID, and SQL Server connection details. Set `QB_ENVIRONMENT` to `sandbox` or `production`. Register the redirect URL in your Intuit app.
3. Back up the database, then review and run `sqlQueries/setup.sql` in the target database.
4. Run `npm start` and open `http://localhost:3000`. Connect QuickBooks once. Tokens are saved in `.qb-tokens.json`.

## Run a sync

```sh
npm run sync
```

Each run adds new records and updates existing ones, then exits. Schedule this command to run automatically. Do not run overlapping syncs. Source records deleted from QuickBooks are not deleted from SQL Server.

You do not need to run `npm start` for each sync. Reconnect only if QuickBooks access is revoked or authorization expires. If you already have a valid refresh token, set `QB_REFRESH_TOKEN` and skip the browser connection.

## Keep credentials safe

Keep `.env` and `.qb-tokens.json` private and backed up. The sync needs write access to the token file so it can save rotated tokens. Keep both files with the deployed app.

To regenerate the SQL setup script after changing the schema, run `npm run db:script`. Run `npm test` for the local test suite; it does not connect to QuickBooks or SQL Server.
