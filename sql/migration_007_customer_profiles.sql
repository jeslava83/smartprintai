-- SmartPrint AI — Migration 007: customer profile data.
--
-- The signup form used to collect only email+password. Now it also
-- collects the customer's name, address and phone up front, so "Mi
-- Cuenta" can show who they are without asking again at every checkout.
-- This does NOT replace the per-order shipping fields on `orders` (a
-- customer can ship to a different address than their own) — it's a
-- separate profile record, one per account.
--
-- Run this in the Supabase SQL Editor, after migration_006_order_payment.sql.

create table if not exists profiles (
  id              uuid primary key references auth.users(id) on delete cascade,
  created_at      timestamptz not null default now(),
  first_name      text not null,
  last_name       text not null,
  address         text not null,
  interior_number text,
  city            text not null,
  state           text not null,
  postal_code     text,
  phone           text not null
);

alter table profiles enable row level security;

-- No policies added on purpose, same pattern as every other table in this
-- project (orders, design_credits, etc.) — with RLS enabled and no
-- policies, only the service-role key (used server-side in the Next.js
-- API routes) can read/write. The anon/public key is blocked entirely by
-- default, so a customer can only ever see their own profile through an
-- API route that filters by their authenticated session.
