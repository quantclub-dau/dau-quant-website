begin;
-- Incoming standings and the player identities they discover commit together.
-- Existing UUID-keyed round snapshots remain readable without a backfill.
alter table public.league_rounds add column cf_entries jsonb check (cf_entries is null);
alter table public.league_players drop constraint league_players_handle_check,
 add constraint league_players_handle_check check(handle ~ '^[a-zA-Z0-9_.-]{1,24}$');
create table public.league_aliases (
 handle text primary key check(handle = lower(handle)),
 player_id uuid not null references public.league_players(id) on delete cascade
);
alter table public.league_aliases enable row level security;
revoke all on public.league_aliases from public, anon, authenticated, service_role;
-- Participants are discovered only by the trigger. Keep moderation in the audit log.
revoke insert,delete,update on public.league_players from authenticated;
grant update(name,active) on public.league_players to authenticated;
drop trigger league_registration on public.league_players;
create trigger league_moderation after update or delete on public.league_players
 for each row execute function public.league_change();

create function public.resolve_league_entries() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if new.cf_entries is null then return new; end if;
 if jsonb_typeof(new.cf_entries) <> 'array' or exists(
   select from jsonb_array_elements(new.cf_entries) item
   where (item->>'handle') is null or item->>'handle' !~ '^[a-zA-Z0-9_.-]{1,24}$'
      or not (item ? 'seconds')
      or (item->'seconds' <> 'null'::jsonb and
       (jsonb_typeof(item->'seconds') <> 'number' or item->>'seconds' !~ '^(-1|[0-9]+)$'
        or (item->>'seconds')::int > extract(epoch from new.ends_at-new.starts_at)))
 ) then raise exception 'Invalid Codeforces entries'; end if;
 insert into public.league_players(handle)
 select item->>'handle' from jsonb_array_elements(new.cf_entries) item
 where not exists(select from public.league_aliases a where a.handle=lower(item->>'handle'))
 order by lower(item->>'handle')
 on conflict (lower(handle)) do nothing;

 -- When two handles belong to one person, prefer the fastest timed solve.
 select coalesce(jsonb_object_agg(r.id,r.seconds),'{}'::jsonb) into new.results
 from (
   select coalesce(a.player_id,p.id) id,
     coalesce(min(e.seconds) filter(where e.seconds>=0),max(e.seconds)) seconds
   from jsonb_to_recordset(new.cf_entries) as e(handle text, seconds int)
   left join public.league_aliases a on a.handle=lower(e.handle)
   left join public.league_players p on lower(p.handle)=lower(e.handle)
   group by 1
 ) r;
 new.cf_entries:=null;
 return new;
end $$;
revoke all on function public.resolve_league_entries() from public;
create trigger league_discovery before insert or update of cf_entries on public.league_rounds
 for each row execute function public.resolve_league_entries();

create function public.merge_league_players(previous_id uuid, current_handle text) returns void
language plpgsql security definer set search_path='' as $$
declare
 old_player public.league_players;
 target public.league_players;
begin
 if not public.is_club_admin() then raise exception 'Publisher required'; end if;
 -- Serialize this rare operation with incoming snapshots.
 lock table public.league_rounds in share row exclusive mode;
 select * into strict old_player from public.league_players where id=previous_id for update;
 select * into strict target from public.league_players where lower(handle)=lower(current_handle) for update;
 if target.id=previous_id then raise exception 'Choose a different handle'; end if;
 update public.league_rounds set results=(results-previous_id::text) ||
   jsonb_build_object(target.id::text,(
    select coalesce(min(t) filter(where t>=0),max(t))
    from (values ((results->>previous_id::text)::int),((results->>target.id::text)::int)) v(t)
   )) where results ? previous_id::text;
 update public.league_aliases set player_id=target.id where player_id=previous_id;
 insert into public.league_aliases values(lower(old_player.handle),target.id);
 update public.league_players set active=active and old_player.active,
   name=coalesce(name,old_player.name) where id=target.id;
 delete from public.league_players where id=previous_id;
end $$;
revoke all on function public.merge_league_players(uuid,text) from public;
grant execute on function public.merge_league_players(uuid,text) to authenticated;
commit;
