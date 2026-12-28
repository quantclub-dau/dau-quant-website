begin;
create table public.league_players (
 id uuid primary key default gen_random_uuid(),
 handle text not null check(handle ~ '^[a-zA-Z0-9_.-]{3,24}$'),
 name text check(length(name) between 1 and 80),
 active boolean not null default true
);
create unique index league_handle on public.league_players(lower(handle));

create table public.league_rounds (
 id uuid primary key default gen_random_uuid(),
 cf_id integer unique not null check(cf_id >= 100000),
 url text not null check(url ~ '^https://codeforces[.]com/(gym|contest|group/[a-zA-Z0-9_-]+/contest)/[0-9]+$' and split_part(url,'/',-1)=cf_id::text),
 title text not null check(length(title) between 1 and 150),
 season text not null check(length(season) between 1 and 60),
 starts_at timestamptz not null,
 ends_at timestamptz not null check(ends_at>starts_at),
 published boolean not null default false,
 auto_sync boolean not null default true,
 editorial text not null default '' check(length(editorial)<=16000),
 release_editorial boolean not null default false,
 -- Keys are private roster IDs. A value is elapsed seconds, -1 for a solve without a time, null for an attempt.
 results jsonb not null default '{}' check(jsonb_typeof(results)='object'),
 synced_at timestamptz,
 attempted_at timestamptz,
 last_error text,
 finished boolean not null default false
);
create unique index league_week on public.league_rounds(date_trunc('week', starts_at at time zone 'Asia/Kolkata'));
alter table public.league_players enable row level security;
alter table public.league_rounds enable row level security;
revoke all on public.league_players, public.league_rounds from public,anon,authenticated;
grant select,insert,update,delete on public.league_players,public.league_rounds to authenticated;
create policy coordinators on public.league_players for all to authenticated using(public.is_club_admin()) with check(public.is_club_admin());
create policy coordinators on public.league_rounds for all to authenticated using(public.is_club_admin()) with check(public.is_club_admin());
grant select on public.league_players to service_role;
grant select,update on public.league_rounds to service_role;

-- Public clients cannot query a roster, a withheld solution, sync diagnostics or an unpublished contest.
create function public.league_snapshot() returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object(
   'cf_id',r.cf_id,'title',r.title,'season',r.season,'url',r.url,'starts_at',r.starts_at,
   'ends_at',r.ends_at,'synced_at',r.synced_at,'finished',r.finished,'delayed',r.last_error is not null,
   'editorial',case when r.release_editorial and now()>=r.ends_at then r.editorial end,
   'entries',coalesce((select jsonb_agg(jsonb_build_object('handle',p.handle,'name',p.name,'seconds',j.value))
     from jsonb_each(r.results) j join public.league_players p on p.id::text=j.key
     where p.active and now()>=r.starts_at),'[]'::jsonb)
 ) order by r.starts_at desc),'[]'::jsonb) from public.league_rounds r where r.published
$$;
revoke all on function public.league_snapshot() from public;
grant execute on function public.league_snapshot() to anon,authenticated;

-- Share a single API budget between scheduled and manual requests.
create table public.league_gate(singleton boolean primary key check(singleton), last_call timestamptz);
insert into public.league_gate values(true,null);
alter table public.league_gate enable row level security;
revoke all on public.league_gate from public,anon,authenticated;
create function public.reserve_league_call() returns boolean language plpgsql security definer set search_path='' as $$
begin
 if current_setting('role',true) is distinct from 'service_role' and not public.is_club_admin() then return false; end if;
 update public.league_gate set last_call=clock_timestamp() where last_call is null or last_call<clock_timestamp()-interval '3 seconds';
 return found;
end $$;
revoke all on function public.reserve_league_call() from public;
grant execute on function public.reserve_league_call() to authenticated,service_role;

-- Record human changes only. Routine refreshes should not crowd the coordinator log.
create function public.league_change() returns trigger language plpgsql security definer set search_path='' as $$
declare doc jsonb;
begin
 if auth.uid() is null then return null; end if;
 doc:=case when tg_op='DELETE' then to_jsonb(old) else to_jsonb(new) end;
 insert into public.club_history(actor,entity,event,label) values(auth.jwt()->>'email',tg_table_name,tg_op,coalesce(doc->>'title',doc->>'handle'));
 return null;
end $$;
create trigger league_registration after insert or update or delete on public.league_players for each row execute function public.league_change();
create trigger league_publication after insert or update of title,season,published,editorial,release_editorial,auto_sync or delete on public.league_rounds for each row execute function public.league_change();
commit;
