-- SmartPrint AI — Migration 005: guest checkout.
--
-- Placing a print order no longer requires an account (the business only
-- wants to gate on payment, not on signup — see project memory
-- 2026-08-03 for the full context on why). Orders can now be created with
-- no user_id; a customer can optionally create an account afterwards to
-- save their order history, at which point the order gets claimed
-- (linked) via /api/orders/[id] PATCH.
--
-- Run this in the Supabase SQL Editor, same place you ran schema.sql,
-- migration_002, migration_003 and migration_004.

alter table orders alter column user_id drop not null;

alter table orders add column if not exists contact_email text;

-- Existing index still works fine with nulls (guest orders just won't
-- match any user_id lookup, which is correct — they're not tied to an
-- account until claimed).
