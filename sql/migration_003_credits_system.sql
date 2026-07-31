-- SmartPrint AI — Migration 003: AI design credits, Stripe purchases,
-- abuse logging and per-call cost tracking.
--
-- Requires Supabase Auth to be enabled on the project (auth.users must
-- exist — it does by default on any Supabase project).
--
-- Run this in the Supabase SQL Editor, same place you ran schema.sql and
-- migration_002_cta_layout.sql.

-- ── design_credits ───────────────────────────────────────────────────────
-- One row per registered user. The free anonymous generation (before
-- signup) is NOT tracked here — see generation_attempts below.
create table if not exists design_credits (
  user_id                 uuid primary key references auth.users(id) on delete cascade,
  free_designs_remaining  int not null default 0,
  paid_designs_remaining  int not null default 0,
  total_designs_generated int not null default 0,
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now()
);

alter table design_credits enable row level security;

-- ── generation_attempts ──────────────────────────────────────────────────
-- Every attempt to generate a design, whatever the outcome. Doubles as the
-- anti-abuse log (fingerprint + ip) and as the record of "has this
-- anonymous visitor already used their one free design".
create table if not exists generation_attempts (
  id                     uuid primary key default gen_random_uuid(),
  created_at             timestamptz not null default now(),
  user_id                uuid references auth.users(id) on delete set null,
  fingerprint            text,
  ip                     text,
  outcome                text not null check (outcome in ('success','blocked_no_credit','rate_limited','error')),
  credit_type_used       text check (credit_type_used in ('free_anon','free','paid','none')),
  generation_session_id  text,
  industry               text,
  side                   text,
  error_message          text
);

create index if not exists idx_gen_attempts_fingerprint on generation_attempts (fingerprint, created_at desc);
create index if not exists idx_gen_attempts_ip on generation_attempts (ip, created_at desc);
create index if not exists idx_gen_attempts_user on generation_attempts (user_id, created_at desc);

alter table generation_attempts enable row level security;

-- ── credit_purchases ─────────────────────────────────────────────────────
create table if not exists credit_purchases (
  id                        uuid primary key default gen_random_uuid(),
  created_at                timestamptz not null default now(),
  user_id                   uuid not null references auth.users(id) on delete cascade,
  stripe_session_id         text not null unique,
  stripe_payment_intent_id  text,
  package_size              int not null check (package_size in (5,20,50)),
  amount_usd                numeric not null,
  status                    text not null default 'pending' check (status in ('pending','completed','refunded'))
);

create index if not exists idx_credit_purchases_user on credit_purchases (user_id, created_at desc);

alter table credit_purchases enable row level security;

-- ── api_cost_log ──────────────────────────────────────────────────────────
-- Real per-call OpenAI cost, so the admin panel can show accumulated spend
-- per user and the package prices in Stripe can be recalibrated with real
-- data instead of the placeholder estimate used to launch.
create table if not exists api_cost_log (
  id                      uuid primary key default gen_random_uuid(),
  created_at              timestamptz not null default now(),
  user_id                 uuid references auth.users(id) on delete set null,
  generation_session_id   text,
  stage                   text not null check (stage in ('analysis','image','vision','concept','final')),
  model                   text not null,
  input_tokens            int,
  output_tokens           int,
  estimated_cost_usd      numeric not null,
  latency_ms              int
);

create index if not exists idx_api_cost_log_user on api_cost_log (user_id, created_at desc);
create index if not exists idx_api_cost_log_session on api_cost_log (generation_session_id);

alter table api_cost_log enable row level security;

-- Recommended: as with schema.sql, only the service-role key (used
-- server-side in the Next.js API routes) should read/write these tables.
-- No policies are added on purpose, which — with RLS enabled — blocks the
-- anon/public key entirely by default.

-- ── consume_design_credit ────────────────────────────────────────────────
-- Atomically spends one credit (free first, then paid) and bumps the
-- lifetime counter, in a single statement so two concurrent requests can
-- never both succeed off the last remaining credit. Returns which bucket
-- was charged, or NULL if the user had nothing left.
create or replace function consume_design_credit(p_user_id uuid)
returns text
language plpgsql
as $$
declare
  v_type text;
begin
  update design_credits
    set free_designs_remaining = free_designs_remaining - 1,
        total_designs_generated = total_designs_generated + 1,
        updated_at = now()
    where user_id = p_user_id and free_designs_remaining > 0
    returning 'free' into v_type;

  if v_type is not null then
    return v_type;
  end if;

  update design_credits
    set paid_designs_remaining = paid_designs_remaining - 1,
        total_designs_generated = total_designs_generated + 1,
        updated_at = now()
    where user_id = p_user_id and paid_designs_remaining > 0
    returning 'paid' into v_type;

  return v_type; -- 'paid' or NULL
end;
$$;

-- ── refund_design_credit ─────────────────────────────────────────────────
-- Called when a credit was consumed but the OpenAI pipeline then failed,
-- so the user isn't charged for a design they never received.
create or replace function refund_design_credit(p_user_id uuid, p_type text)
returns void
language plpgsql
as $$
begin
  if p_type = 'free' then
    update design_credits
      set free_designs_remaining = free_designs_remaining + 1,
          total_designs_generated = greatest(total_designs_generated - 1, 0),
          updated_at = now()
      where user_id = p_user_id;
  elsif p_type = 'paid' then
    update design_credits
      set paid_designs_remaining = paid_designs_remaining + 1,
          total_designs_generated = greatest(total_designs_generated - 1, 0),
          updated_at = now()
      where user_id = p_user_id;
  end if;
end;
$$;

-- ── add_paid_designs ──────────────────────────────────────────────────────
-- Called by the Stripe webhook after a successful checkout. Upserts so the
-- very first purchase also creates the design_credits row.
create or replace function add_paid_designs(p_user_id uuid, p_amount int)
returns void
language plpgsql
as $$
begin
  insert into design_credits (user_id, paid_designs_remaining)
  values (p_user_id, p_amount)
  on conflict (user_id)
  do update set paid_designs_remaining = design_credits.paid_designs_remaining + p_amount,
                updated_at = now();
end;
$$;

-- ── user_cost_summary ────────────────────────────────────────────────────
-- Powers the admin "Costos & Ingresos" panel: real OpenAI spend vs. Stripe
-- revenue per user, so package prices can be recalibrated with real data
-- instead of the launch estimate in lib/credits/pricing.ts.
create or replace view user_cost_summary as
select
  u.id as user_id,
  u.email,
  coalesce(c.total_designs_generated, 0) as designs_generated,
  coalesce(c.free_designs_remaining, 0) as free_remaining,
  coalesce(c.paid_designs_remaining, 0) as paid_remaining,
  coalesce(cost.total_cost, 0) as total_cost_usd,
  coalesce(rev.total_revenue, 0) as total_revenue_usd
from auth.users u
left join design_credits c on c.user_id = u.id
left join (
  select user_id, sum(estimated_cost_usd) as total_cost
  from api_cost_log
  where user_id is not null
  group by user_id
) cost on cost.user_id = u.id
left join (
  select user_id, sum(amount_usd) as total_revenue
  from credit_purchases
  where status = 'completed'
  group by user_id
) rev on rev.user_id = u.id
where c.user_id is not null or cost.user_id is not null or rev.user_id is not null
order by total_cost_usd desc nulls last;
