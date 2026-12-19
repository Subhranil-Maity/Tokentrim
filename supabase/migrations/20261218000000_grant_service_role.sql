-- Grant table and RPC privileges to service_role (required when Supabase auto-grant is off)
grant usage on schema public to service_role;

grant select, insert, update, delete on table
  reports,
  leads,
  rate_limits,
  llm_spend
to service_role;

grant execute on function hit_rate_limit(text, int, int) to service_role;
grant execute on function reserve_llm_budget(bigint, bigint) to service_role;
