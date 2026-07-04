# SmartERP — Setup Guide

This is the MVP scope of SmartERP: Login/Signup, Company selection,
Customer/Supplier Ledgers, Stock Items. Sales & Purchase Vouchers are
stubbed for now and will be built next.

## What's already built
- Login & Signup (Supabase Auth)
- Company create/select/delete (max 5 per user)
- Dashboard shell with sidebar (Masters / Vouchers menu)
- Customer Ledger — create/edit/delete/search (table via TanStack Table, form via React Hook Form)
- Supplier Ledger — same as above, different type
- Stock Items master — create/edit/delete/search, with low-stock highlight

## What's not built yet (next message)
- Sales Voucher (the actual billing screen, stock auto-decreases)
- Purchase Voucher (stock auto-increases)
- Invoice print/PDF view

## 1. Install dependencies
```
cd smarterp
npm install
```

## 2. Create a Supabase project
1. Go to https://supabase.com → New Project (free tier is fine).
2. Once it's ready, go to **Project Settings → API**.
3. Copy the **Project URL** and the **anon public key**.

## 3. Set environment variables
```
cp .env.local.example .env.local
```
Open `.env.local` and paste your Project URL + anon key:
```
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
```

## 4. Create the database tables
1. In Supabase, go to **SQL Editor → New query**.
2. Open `sql/schema.sql` from this project, paste the whole thing, click **Run**.
3. This creates all 7 tables + basic Row Level Security so each user only sees their own data.

## 5. (Recommended) Turn off email confirmation for faster testing
Supabase → **Authentication → Providers → Email** → turn off "Confirm email".
This way signup logs you in immediately instead of waiting for a confirmation email.
You can turn it back on later if you want it for the final submission.

## 6. Run the app
```
npm run dev
```
Open http://localhost:3000 — it should redirect you to `/login`.

## How the flow works
1. Sign up → creates a Supabase Auth user.
2. Log in → redirected to `/companies`.
3. Create a company (or select one) → stored in localStorage as the "active company".
4. Dashboard → sidebar shows Masters (Customer/Supplier/Stock) and Vouchers.
5. Every table (`ledgers`, `stock_items`, etc.) is filtered by `company_id`, so each
   company's data stays separate — this is how the "multi-company" requirement
   from the doc is satisfied without overcomplicating things.

## Folder structure
```
app/                 → pages (Next.js App Router)
  login/              → login page
  signup/             → signup page
  companies/           → company select/create screen
  dashboard/
    layout.jsx         → sidebar + auth guard wrapper for all dashboard pages
    ledgers/customers/  → customer ledger page
    ledgers/suppliers/  → supplier ledger page
    stock-items/        → stock item master page
    vouchers/sales/      → sales voucher (placeholder for now)
    vouchers/purchase/   → purchase voucher (placeholder for now)
components/
  ui/                 → Button, Input, Label, Card (hand-written shadcn-style primitives)
  Sidebar.jsx          → left nav
  LedgerManager.jsx    → shared CRUD component used by BOTH customer & supplier pages
lib/
  supabaseClient.js    → the one Supabase connection used everywhere
  activeCompany.js     → remembers which company is "open" right now
  utils.js             → small className helper
sql/
  schema.sql           → run this once in Supabase
```

## Why no separate Express backend?
The brief allows "PostgreSQL / Supabase". Supabase gives you a PostgreSQL
database with auto-generated APIs and built-in auth, so you don't need to
hand-write Express routes for basic CRUD — the Supabase JS client
(`supabase.from("table").select()/insert()/update()/delete()`) talks
directly to the database with security rules (RLS) enforced server-side.
This is a legitimate, production-used pattern — not a shortcut that
weakens the project.

## Deployment (for submission day)
- Frontend: push this folder to a GitHub repo → import into Vercel → add the
  same two env vars in Vercel's project settings → deploy.
- Database: already hosted on Supabase, nothing extra to deploy.
