-- SmartPrint AI — Migration 004: customer orders.
--
-- Lets a logged-in customer see their own order history and status
-- ("Mi Cuenta") after placing a print order. Run this in the Supabase SQL
-- Editor, same place you ran schema.sql, migration_002 and migration_003.
--
-- Payment note: card number/expiry/CVV are NEVER stored here or anywhere
-- server-side — only which payment method the customer picked
-- (card/apple/google/paypal). Checkout itself is still a demo flow (no real
-- Stripe charge wired for print orders yet); this table just makes order
-- placement and status real/persisted instead of a client-only illusion.

create table if not exists orders (
  id                uuid primary key default gen_random_uuid(),
  created_at        timestamptz not null default now(),
  user_id           uuid not null references auth.users(id) on delete cascade,

  -- Design snapshot for this order (data URLs today, same as everywhere
  -- else in this codebase — see [[project_smartprint_landing_page_redesign]]
  -- for the known follow-up of moving these to real file storage).
  design_id         text,
  front_image_url   text,
  back_image_url    text,
  pdf_url           text,

  quantity          text not null,
  wants_email       boolean not null default false,
  unit_price_usd    numeric not null,
  total_usd         numeric not null,

  ship_full_name    text not null,
  ship_address      text not null,
  ship_city         text,
  ship_state        text,
  ship_zip          text,
  ship_country      text,

  payment_method    text not null check (payment_method in ('card','apple','google','paypal')),
  status            text not null default 'processing' check (status in ('processing','printing','shipped','delivered')),
  tracking_number   text
);

create index if not exists idx_orders_user on orders (user_id, created_at desc);

alter table orders enable row level security;

-- No policies added on purpose, same as migration_003's tables — with RLS
-- enabled and no policies, only the service-role key (used server-side in
-- the Next.js API routes) can read/write. The anon/public key is blocked
-- entirely by default, so a customer can only ever see their own orders
-- through /api/orders, which filters by their authenticated session.
