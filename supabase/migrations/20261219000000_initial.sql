-- First database setup: reports, leads, and the two abuse-protection tables.
--
-- Who can read what: only our server, using the secret key. Two locks protect the data.
--   1. Row Level Security is on with NO policies, so public keys see no rows.
--   2. Table permissions are removed from the public roles as well.
-- The secret key acts as the "service_role" role, which skips lock 1 and is granted
-- access explicitly below.

begin;

-- Saved reports. "slug" is the random part of the public URL.
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  workload jsonb not null,
  results jsonb not null,
  created_at timestamptz not null default now()
);

-- People who asked for their report by email. Kept apart from "reports", so a public
-- report page never has to load anyone's email or company.
create table public.leads (
  id uuid primary key default gen_random_uuid(),
  report_id uuid references public.reports (id) on delete set null,
  email text not null check (char_length(email) between 3 and 320),
  company text check (char_length(company) <= 200),
  role text check (char_length(role) <= 200),
  spend_band text check (char_length(spend_band) <= 50),
  created_at timestamptz not null default now()
);
create index leads_report_id_idx on public.leads (report_id);

-- One row per UTC day: how much we have spent on the LLM.
create table public.llm_usage (
  date date primary key,
  request_count integer not null default 0,
  estimated_cost_usd numeric(12, 6) not null default 0 check (estimated_cost_usd >= 0)
);

-- One row per visitor, route and time window. ip_hash is a keyed hash, never the IP.
create table public.rate_limits (
  ip_hash text not null,
  route text not null,
  window_start timestamptz not null,
  count integer not null default 0,
  primary key (ip_hash, route, window_start)
);
create index rate_limits_window_start_idx on public.rate_limits (window_start);

alter table public.reports enable row level security;
alter table public.leads enable row level security;
alter table public.llm_usage enable row level security;
alter table public.rate_limits enable row level security;

revoke all on public.reports, public.leads, public.llm_usage, public.rate_limits
  from public, anon, authenticated;
grant select, insert, update, delete
  on public.reports, public.leads, public.llm_usage, public.rate_limits
  to service_role;

-- ---------------------------------------------------------------------------
-- Functions. Each does its check and its update in ONE step inside the database.
-- If the server read a number, decided, and then wrote it back, two requests at the
-- same moment could both pass the check.
-- ---------------------------------------------------------------------------

-- Counts this request. Returns true while the visitor is within the limit.
create function public.check_rate_limit(
  p_ip_hash text,
  p_route text,
  p_limit integer,
  p_window_seconds integer
) returns boolean
language plpgsql
set search_path = ''
as $$
declare
  v_window timestamptz :=
    to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
  v_count integer;
begin
  -- Old windows are useless, and deleting them means we do not keep visitor hashes.
  delete from public.rate_limits r where r.window_start < now() - interval '1 day';

  insert into public.rate_limits as r (ip_hash, route, window_start, count)
  values (p_ip_hash, p_route, v_window, 1)
  on conflict (ip_hash, route, window_start) do update set count = r.count + 1
  returning r.count into v_count;

  return v_count <= p_limit;
end;
$$;

-- Sets money aside BEFORE an LLM call. Returns today's date (UTC) if there was room
-- under the cap, or null if the call must not happen.
create function public.reserve_llm_spend(p_cost numeric, p_cap numeric) returns date
language plpgsql
set search_path = ''
as $$
declare
  v_today date := (now() at time zone 'utc')::date;
  v_reserved date;
begin
  insert into public.llm_usage (date) values (v_today) on conflict do nothing;

  update public.llm_usage u
  set request_count = u.request_count + 1,
      estimated_cost_usd = u.estimated_cost_usd + p_cost
  where u.date = v_today and u.estimated_cost_usd + p_cost <= p_cap
  returning u.date into v_reserved;

  return v_reserved;
end;
$$;

-- After the call, replaces the amount set aside with the real cost.
create function public.settle_llm_spend(p_date date, p_reserved numeric, p_actual numeric)
returns void
language sql
set search_path = ''
as $$
  update public.llm_usage u
  set estimated_cost_usd = greatest(0, u.estimated_cost_usd - p_reserved + p_actual)
  where u.date = p_date;
$$;

-- New functions can be called by everyone by default, so close that too.
revoke execute on function public.check_rate_limit(text, text, integer, integer)
  from public, anon, authenticated;
revoke execute on function public.reserve_llm_spend(numeric, numeric)
  from public, anon, authenticated;
revoke execute on function public.settle_llm_spend(date, numeric, numeric)
  from public, anon, authenticated;
grant execute on function public.check_rate_limit(text, text, integer, integer) to service_role;
grant execute on function public.reserve_llm_spend(numeric, numeric) to service_role;
grant execute on function public.settle_llm_spend(date, numeric, numeric) to service_role;

commit;
