# Mirandy Rose Insights

Private client dashboard for Mirandy Rose Enterprises LLC, built by SparkBeta Tech.
Next.js (Node.js) app: Overview, Profit & Loss, Transactions, Taxes, Reports & files, Settings, with a sign-in.

## Run it

1. `npm install`
2. Copy `.env.example` to `.env.local` and fill it in:
   - `ADMIN_EMAIL`: the client's sign-in email
   - `ADMIN_PASSWORD_HASH`: make it with `node scripts/hash-password.mjs "the-password"`
   - `SESSION_SECRET`: 32+ random characters (`openssl rand -hex 32`)
3. Put the transactions file at `data/transactions.csv` (columns: id,date,payee,description,amount,category).
4. `npm run build` then `npm start` (port 3000, or set `PORT`).

Every page and `/api/transactions` need a signed-in session. Data never sits in `public/`.

## Not wired yet

- Settings: save, two-step sign-in and notification switches are display only.
- Download PDF buttons on Profit & Loss and Reports.
- Live QuickBooks sync (figures are the April–November 2026 books).
