-- Adds release_llm_budget(p_amount bigint) to refund unused worst-case budget
-- reservations on the current UTC day without ever dropping micro_usd below 0.
-- Safe to re-run. Service role only.

create or replace function public.release_llm_budget(p_amount bigint)
returns void
language plpgsql
as $$
begin
  if p_amount is null or p_amount <= 0 then
    return;
  end if;

  update public.llm_spend
  set micro_usd = greatest(0, micro_usd - p_amount)
  where day = current_date;
end;
$$;

revoke execute on function public.release_llm_budget(bigint) from public, anon, authenticated;
grant execute on function public.release_llm_budget(bigint) to service_role;
