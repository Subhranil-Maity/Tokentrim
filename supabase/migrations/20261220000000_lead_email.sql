-- Add email delivery tracking columns and idempotency index to public.leads.
-- Safe to re-run on the same database.

alter table public.leads
  add column if not exists email_status text not null default 'pending',
  add column if not exists resend_id text,
  add column if not exists email_sent_at timestamptz;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'leads_email_status_check'
      and conrelid = 'public.leads'::regclass
  ) then
    alter table public.leads
      add constraint leads_email_status_check
      check (email_status in ('pending', 'sent', 'failed', 'skipped'));
  end if;
end $$;

create unique index if not exists leads_report_email_kind_idx
  on public.leads (report_id, lower(email), kind);

-- Confirm RLS remains enabled on leads with no policies (service_role only).
alter table public.leads enable row level security;
