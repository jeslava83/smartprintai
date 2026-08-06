-- SmartPrint AI — Migration 008: QR codes.
--
-- One row per QR the customer creates. Kept as its own table rather than
-- columns on `orders` so the same QR can be reused across several orders
-- and products later (the "QR Manager" planned for v2.0) without any
-- further migration.
--
-- Both renderings are stored: the SVG is vector and stays sharp at any
-- print size, the PNG is what gets composited onto the card back. The
-- destination URL is kept too, so a QR can be re-rendered from scratch if
-- a file is ever lost.
--
-- Run this in the Supabase SQL Editor, after migration_007_customer_profiles.sql.

create table if not exists qr_codes (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  -- Null for guests: QR creation happens before checkout, and checkout does
  -- not require an account (see migration_005_guest_orders.sql).
  user_id     uuid references auth.users(id) on delete set null,
  -- web | instagram | facebook | whatsapp | google_reviews
  kind        text not null,
  -- The normalised destination (https:// added when the customer omits it).
  target_url  text not null,
  svg_url     text,
  png_url     text,
  label       text
);

-- The QR attached to an order, if any. Nulled rather than cascaded so
-- deleting a saved QR never destroys the record of what was printed.
alter table orders add column if not exists qr_code_id uuid references qr_codes(id) on delete set null;

create index if not exists qr_codes_user_id_idx on qr_codes(user_id);

alter table qr_codes enable row level security;

-- No policies, same as every other table here: only the service-role key
-- (used server-side in the API routes) can read or write. The anon key is
-- blocked entirely, so one customer can never enumerate another's QR codes.
