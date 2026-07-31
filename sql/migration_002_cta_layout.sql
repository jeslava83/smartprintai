-- SmartPrint AI Design Engine — Migration 002
-- Adds the two new signature columns needed for CTA + layout learning
-- (stage 12). Safe to run on your existing database — it only adds
-- columns, it does not touch any data you already have.
--
-- Run this in the Supabase SQL Editor, same place you ran schema.sql.

alter table generation_records
  add column if not exists cta_signature text not null default 'legacy',
  add column if not exists layout_signature text not null default 'legacy';

-- industry_profiles.weights is a jsonb column — no schema change needed
-- there. Older rows saved before this upgrade won't have "cta" or
-- "layout" keys inside that JSON; the application code (knowledgeBase.ts)
-- already backfills those as empty objects automatically when it reads
-- an old row, so no data migration is required for that table.
