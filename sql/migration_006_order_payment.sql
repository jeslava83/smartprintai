-- SmartPrint AI — Migration 006: real Stripe payment for print orders.
--
-- Until now, "Realizar Pedido" was a fake inline card form that never
-- talked to Stripe. This wires it to a real Stripe Checkout Session
-- (test mode to start). The order row is created BEFORE the Stripe
-- redirect (so we have something to attach the session to and can render
-- the final design once payment is verified), but `paid` stays false
-- until /api/orders/[id]/confirm-payment verifies the session server-side
-- with Stripe on the way back — nothing here trusts the client's word
-- that payment happened.
--
-- concept_snapshot/customer_info_snapshot exist because a real Stripe
-- redirect leaves the site entirely — all in-memory React state (which
-- concept was picked, the customer's form info) is gone when the browser
-- comes back. Snapshotting them into the order row lets the final design
-- be generated server-side on return, with no dependency on client state
-- surviving the round trip.
--
-- Run this in the Supabase SQL Editor, after migration_005_guest_orders.sql
-- (run both together if migration_005 hasn't been applied yet).

alter table orders add column if not exists paid boolean not null default false;
alter table orders add column if not exists stripe_session_id text;
alter table orders add column if not exists concept_snapshot jsonb;
alter table orders add column if not exists customer_info_snapshot jsonb;
