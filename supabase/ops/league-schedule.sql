-- Run as the owner of the live project only. Do not run a second scheduler.
-- Requires pg_cron, http, and a Vault entry matching Vercel's CRON_SECRET.
begin;
create schema if not exists quant_automation;
revoke all on schema quant_automation from public, anon, authenticated;

create or replace function quant_automation.sync_league()
returns integer language plpgsql security invoker
set search_path = ''
as $$
declare
  bearer text;
  result extensions.http_response;
begin
  -- Avoid network requests between rounds. The endpoint checks due() again.
  if not exists (
    select 1 from public.league_rounds
    where auto_sync and starts_at <= now()
      and (attempted_at is null or attempted_at <= now() - interval '12 minutes')
      and (now() < ends_at + interval '30 minutes'
        or synced_at is null or synced_at < ends_at
        or (now() >= ends_at + interval '2 hours' and synced_at < ends_at + interval '2 hours')
        or (now() <= ends_at + interval '30 days' and synced_at <= now() - interval '1 day'))
  ) then return 0; end if;

  select decrypted_secret into strict bearer from vault.decrypted_secrets
    where name = 'quant_league_schedule';
  perform extensions.http_set_curlopt('CURLOPT_TIMEOUT_MS', '65000');
  select * into result from extensions.http((
    'POST', 'https://quant-club-dau.vercel.app/api/cron/sync-league',
    array[extensions.http_header('Authorization', 'Bearer ' || bearer)],
    'application/json', '{}'
  )::extensions.http_request);
  if result.status is distinct from 200 then
    raise exception 'League sync returned HTTP %', result.status;
  end if;
  return (result.content::jsonb ->> 'updated')::integer;
end;
$$;
revoke all on function quant_automation.sync_league() from public, anon, authenticated;
select cron.schedule('quant-league', '7,22,37,52 * * * *',
  'select quant_automation.sync_league()');
commit;
