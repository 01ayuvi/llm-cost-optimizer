-- What a lead asked for, besides saving their report.
-- Safe to run twice. New columns get the table's existing protection: Row Level Security
-- stays on, and only our server's secret key can read or write them.

begin;

alter table public.leads
  -- Saves over $1,000 a month and asked to talk to Meterline.
  add column if not exists call_requested boolean not null default false,
  -- Asked to hear when prices drop for the models they use.
  add column if not exists price_alert boolean not null default false;

commit;

-- Tell Supabase's API about the new columns right away.
notify pgrst, 'reload schema';
