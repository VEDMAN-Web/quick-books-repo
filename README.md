# Mirandy Rose Insights

Private client dashboard for Mirandy Rose Enterprises LLC, built by SparkBeta Tech.
Next.js (Node.js) app: Overview, Profit & Loss, Transactions, Taxes, Reports & files, Settings, with a sign-in.

## Run it

1. `npm install`
2. Copy `.env.example` to `.env.local` and fill it in:
   - `ADMIN_EMAIL`: the client's sign-in email
   - `ADMIN_PASSWORD_HASH`: make it with `node scripts/hash-password.mjs "the-password"`
   - `SESSION_SECRET`: 32+ random characters (`openssl rand -hex 32`)
3. Put the data files in `data/` (they are kept out of git):
   - `transactions.csv`: bank transactions (id,date,payee,description,amount,category)
   - `whatnot.csv`: one row per month from the Whatnot statement (see "Monthly update")
   - `rules.json`: payee rules (start from `rules.example.json`)
4. `npm run build` then `npm start` (port 3000, or set `PORT`).

Every page and `/api/transactions` need a signed-in session. Data never sits in `public/`.

## Monthly update

Every screen works out its numbers from the files in `data/`, so a new month needs no code change.

1. Download the month's Bank of America statement as CSV and run
   `node scripts/add-transactions.mjs path/to/statement.csv`.
   It skips rows already in the books, sorts new rows with `data/rules.json`,
   and lists any it could not sort as "Needs review".
2. Open `data/transactions.csv` and give each "Needs review" row a category.
   For a payee that will come back, add a rule to `data/rules.json` instead.
3. Add one line to `data/whatnot.csv` with the month's figures from the Whatnot statement
   (month,sales,tips,other_credits,commission,processing,boost,shipping,surcharges,refunds,other_adjustments,payouts).
   The month appears in Profit & Loss, Reports and Overview once this line is there.
4. Restart is not needed; refresh the dashboard.

## Not wired yet

- Settings: save, two-step sign-in and notification switches are display only.
- Download PDF buttons on Profit & Loss and Reports.
- Live QuickBooks sync (figures are the April–November 2026 books).

## End-to-end tests

```
npx playwright install chromium   # first time only
npm run test:e2e
```

Builds the app and runs every check in `e2e/` (sign-in, all pages on desktop and phone, pop-ups, (i) help, tour, statement upload, undo) against the made-up books in `e2e/fixtures`. Real data in `data/` is never touched. Report: `e2e/.report/index.html`.

## Deploy

On the server, in `/opt/mirandy-rose/app`: `bash scripts/deploy.sh`. It builds in a side folder, so the live site stays up during the build.
