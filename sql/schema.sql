
create extension if not exists "pgcrypto";

-- 1. Companies (max 5 per user, enforced in the app layer)
create table if not exists companies (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) not null,
  name text not null,
  address text,
  gst_number text,
  state text,
  created_at timestamptz default now()
);

-- 2. Ledgers (Customer + Supplier masters live in one table, split by `type`)
create table if not exists ledgers (
  id uuid primary key default gen_random_uuid(),
  company_id uuid references companies(id) on delete cascade not null,
  type text not null check (type in ('customer', 'supplier')),
  name text not null,
  mobile text,
  address text,
  opening_balance numeric default 0,
  created_at timestamptz default now()
);

-- 3. Stock Items master
create table if not exists stock_items (
  id uuid primary key default gen_random_uuid(),
  company_id uuid references companies(id) on delete cascade not null,
  name text not null,
  sku text,
  unit text default 'PCS',
  purchase_price numeric default 0,
  selling_price numeric default 0,
  quantity numeric default 0,
  gst_percent numeric default 0,
  created_at timestamptz default now()
);

-- 4. Sales Vouchers (header) + items (lines)
create table if not exists sales_vouchers (
  id uuid primary key default gen_random_uuid(),
  company_id uuid references companies(id) on delete cascade not null,
  customer_id uuid references ledgers(id) not null,
  invoice_no text not null,
  voucher_date date default current_date,
  total_amount numeric default 0,
  gst_amount numeric default 0,
  created_at timestamptz default now()
);

create table if not exists sales_voucher_items (
  id uuid primary key default gen_random_uuid(),
  voucher_id uuid references sales_vouchers(id) on delete cascade not null,
  stock_item_id uuid references stock_items(id) not null,
  quantity numeric not null,
  rate numeric not null,
  amount numeric not null
);

-- 5. Purchase Vouchers (header) + items (lines)
create table if not exists purchase_vouchers (
  id uuid primary key default gen_random_uuid(),
  company_id uuid references companies(id) on delete cascade not null,
  supplier_id uuid references ledgers(id) not null,
  invoice_no text not null,
  voucher_date date default current_date,
  total_amount numeric default 0,
  gst_amount numeric default 0,
  created_at timestamptz default now()
);

create table if not exists purchase_voucher_items (
  id uuid primary key default gen_random_uuid(),
  voucher_id uuid references purchase_vouchers(id) on delete cascade not null,
  stock_item_id uuid references stock_items(id) not null,
  quantity numeric not null,
  rate numeric not null,
  amount numeric not null
);


alter table companies enable row level security;
alter table ledgers enable row level security;
alter table stock_items enable row level security;
alter table sales_vouchers enable row level security;
alter table sales_voucher_items enable row level security;
alter table purchase_vouchers enable row level security;
alter table purchase_voucher_items enable row level security;

create policy "Users manage their own companies"
  on companies for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users manage ledgers of their companies"
  on ledgers for all
  using (company_id in (select id from companies where user_id = auth.uid()))
  with check (company_id in (select id from companies where user_id = auth.uid()));

create policy "Users manage stock items of their companies"
  on stock_items for all
  using (company_id in (select id from companies where user_id = auth.uid()))
  with check (company_id in (select id from companies where user_id = auth.uid()));

create policy "Users manage sales vouchers of their companies"
  on sales_vouchers for all
  using (company_id in (select id from companies where user_id = auth.uid()))
  with check (company_id in (select id from companies where user_id = auth.uid()));

create policy "Users manage sales voucher items"
  on sales_voucher_items for all
  using (voucher_id in (
    select sv.id from sales_vouchers sv
    join companies c on c.id = sv.company_id
    where c.user_id = auth.uid()
  ))
  with check (voucher_id in (
    select sv.id from sales_vouchers sv
    join companies c on c.id = sv.company_id
    where c.user_id = auth.uid()
  ));

create policy "Users manage purchase vouchers of their companies"
  on purchase_vouchers for all
  using (company_id in (select id from companies where user_id = auth.uid()))
  with check (company_id in (select id from companies where user_id = auth.uid()));

create policy "Users manage purchase voucher items"
  on purchase_voucher_items for all
  using (voucher_id in (
    select pv.id from purchase_vouchers pv
    join companies c on c.id = pv.company_id
    where c.user_id = auth.uid()
  ))
  with check (voucher_id in (
    select pv.id from purchase_vouchers pv
    join companies c on c.id = pv.company_id
    where c.user_id = auth.uid()
  ));
