-- SmartPrint AI — Migration 009: background render jobs.
--
-- The final design used to be rendered inside the confirm-payment request,
-- which took ~110s. Vercel's Hobby plan kills every function at 60s, so on
-- that plan the customer would pay and the design would silently never
-- attach. Rather than pay for Pro, the render now runs as an OpenAI
-- background job: we start it (<1s), store the response ids here, and a
-- separate polling endpoint collects the images once they're ready. Every
-- request involved is short.
--
-- Run this in the Supabase SQL Editor, after migration_008_qr_codes.sql.

alter table orders add column if not exists render_front_id text;
alter table orders add column if not exists render_back_id  text;

-- pending  = jobs started, images not collected yet
-- done     = images rendered, processed and stored
-- failed   = OpenAI reported failure; needs a manual re-trigger
alter table orders add column if not exists render_status text;

-- Lets an operator find orders whose render never completed.
create index if not exists orders_render_status_idx on orders(render_status);
