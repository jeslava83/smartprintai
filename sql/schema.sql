-- SmartPrint AI Design Engine — Supabase/Postgres schema
-- Run this once in the Supabase SQL editor (or via psql) before using the engine.

create table if not exists generation_records (
  id                     text primary key,
  created_at             timestamptz not null default now(),
  industry               text not null,
  side                   text not null,
  style                  text not null,
  palette_signature      text not null,
  typography_signature   text not null,
  composition_signature  text not null,
  cta_signature          text not null,
  layout_signature       text not null,
  prompt                 text not null,
  image_url              text not null,
  score                  jsonb not null,
  attempt                int not null,
  below_threshold        boolean not null,
  user_choice            text not null default 'pending',
  generation_time_ms     int not null
);

create index if not exists idx_generation_records_industry on generation_records (industry);
create index if not exists idx_generation_records_created_at on generation_records (created_at);

create table if not exists industry_profiles (
  industry        text primary key,
  sample_count    int not null default 0,
  weights         jsonb not null default '{"palette":{},"typography":{},"composition":{},"style":{},"cta":{},"layout":{}}'::jsonb,
  best_avg_score  numeric not null default 0,
  updated_at      timestamptz not null default now()
);

-- Recommended: enable Row Level Security and only allow the service-role
-- key (used server-side in the Next.js API routes) to read/write. The
-- anon/public key should never see these tables directly.
alter table generation_records enable row level security;
alter table industry_profiles enable row level security;
