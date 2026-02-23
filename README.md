# Weekly Budget App

Week-by-week spending plan with cash flow and debt views. Bank vs. credit split, income timing, bills, and Plaid transaction sync.

## Setup

1. Copy `.env.local.example` to `.env.local` and set Supabase URL and anon key.
2. Run Supabase migrations (via Supabase CLI or Dashboard SQL).
3. `npm install` then `npm run dev`.

## Plaid (transaction sync)

To sync transactions from your bank or credit cards:

1. Create an account at [Plaid Dashboard](https://dashboard.plaid.com/).
2. Get your **Client ID** and **Secret** (Sandbox for testing, Development or Production for live).
3. Add to `.env.local`:
   - `PLAID_CLIENT_ID=...`
   - `PLAID_SECRET=...`
   - `PLAID_ENV=sandbox` (or `development` / `production`)
4. In the app: **Settings → Accounts** → choose an account → **Link with Plaid**. Complete the Plaid Link flow; transactions will sync for that account. Use **Sync now** anytime to pull new transactions.

Synced transactions appear in **Transactions** with source "plaid". You can assign categories there. Each account can be linked to one Plaid account (one bank or card).
