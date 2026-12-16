create table reports (
  id text primary key,
  workload jsonb not null,
  result jsonb not null,
  pricing_version text not null,
  created_at timestamptz default now()
);

create table leads (
  id uuid primary key default gen_random_uuid(),
  report_id text references reports(id),
  email text not null,
  company text, role text, spend_band text,
  kind text not null default 'report' check (kind in ('report','price_alert','call')),
  created_at timestamptz default now()
);

create table rate_limits (
  key text, window_start timestamptz, count int not null default 0,
  primary key (key, window_start)
);

create table llm_spend (
  day date primary key,
  micro_usd bigint not null default 0,
  calls int not null default 0
);

alter table reports enable row level security;
alter table leads enable row level security;
alter table rate_limits enable row level security;
alter table llm_spend enable row level security;
-- no policies: only the service key can read or write

create function hit_rate_limit(p_key text, p_window int, p_max int)
returns boolean language plpgsql as $$
declare ws timestamptz; c int;
begin
  ws := to_timestamp(floor(extract(epoch from now())/p_window)*p_window);
  insert into rate_limits(key, window_start, count) values (p_key, ws, 1)
  on conflict (key, window_start) do update set count = rate_limits.count + 1
  returning count into c;
  return c <= p_max;
end $$;

create function reserve_llm_budget(p_cost bigint, p_cap bigint)
returns boolean language plpgsql as $$
declare ok int;
begin
  insert into llm_spend(day) values (current_date) on conflict do nothing;
  update llm_spend set micro_usd = micro_usd + p_cost, calls = calls + 1
  where day = current_date and micro_usd + p_cost <= p_cap;
  get diagnostics ok = row_count;
  return ok = 1;
end $$;
