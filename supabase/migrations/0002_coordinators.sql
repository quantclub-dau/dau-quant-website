begin;
alter table public.admin_users drop constraint admin_users_role_check;
alter table public.admin_users add constraint admin_users_role_check
 check (role in ('super_admin','editor','convener','core_member','contributor'));

create function public.club_role() returns text language sql stable security definer set search_path='' as $$
 select a.role from public.admin_users a join auth.users u on lower(a.email)=lower(u.email)
 where u.id=auth.uid() and u.email_confirmed_at is not null and lower(u.email)=lower(auth.jwt()->>'email')
$$;
revoke all on function public.club_role() from public;
grant execute on function public.club_role() to authenticated;

-- Existing editor policies now require publishing rights. Writer roles only
-- gain access through the narrowly scoped policies below.
create or replace function public.is_club_admin() returns boolean language sql stable security definer set search_path='' as $$
 select coalesce(public.club_role() in ('super_admin','editor','convener'),false)
$$;
create function public.list_club_access() returns table(email text,full_name text,role text)
language sql stable security definer set search_path='' as $$
 select a.email,a.full_name,a.role from public.admin_users a
 where public.club_role()='super_admin' order by lower(a.email)
$$;
create function public.set_club_access(target_email text, target_name text, target_role text)
 returns void language plpgsql security definer set search_path='' as $$
begin
 lock table public.admin_users in share row exclusive mode;
 if public.club_role() is distinct from 'super_admin'
   or lower(target_email)=lower(auth.jwt()->>'email') then
   raise exception 'Access denied' using errcode='42501';
 end if;
 if target_role='revoke' then
   delete from public.admin_users where lower(email)=lower(target_email);
   if not found then raise exception 'Unknown account'; end if;
 else
   if length(trim(target_name)) not between 1 and 120 or length(target_email)>254
      or target_email !~ '^[^ @]+@[^ @]+[.][^ @]+$' then raise exception 'Invalid account'; end if;
   insert into public.admin_users(email,full_name,role) values(lower(target_email),trim(target_name),target_role)
   on conflict (lower(email)) do update set role=excluded.role,full_name=excluded.full_name;
 end if;
end $$;
revoke all on function public.list_club_access(), public.set_club_access(text,text,text) from public;
grant execute on function public.list_club_access(), public.set_club_access(text,text,text) to authenticated;

create function public.clear_review() returns trigger language plpgsql set search_path='' as $$
begin
 if new.published then new.draft_owner:=null; new.submitted:=false; end if;
 return new;
end $$;

do $$
declare t text; allowed text;
begin
 foreach t in array array['blog_posts','problems','resources','sessions'] loop
   allowed:=case when t='blog_posts' then 'public.club_role() in (''core_member'',''contributor'')' else 'public.club_role()=''core_member''' end;
   execute format('alter table public.%I add column draft_owner uuid, add column submitted boolean not null default false',t);
   execute format('create trigger clear_review before insert or update on public.%I for each row execute function public.clear_review()',t);
   execute format('create policy own_drafts on public.%I for select to authenticated using ((%s) and draft_owner=auth.uid() and not published)',t,allowed);
   execute format('create policy draft_insert on public.%I for insert to authenticated with check ((%s) and draft_owner=auth.uid() and not published)',t,allowed);
   execute format('create policy draft_edit on public.%I for update to authenticated using ((%s) and draft_owner=auth.uid() and not published and not submitted) with check ((%s) and draft_owner=auth.uid() and not published)',t,allowed,allowed);
 end loop;
end $$;
alter policy visitors on public.blog_posts using (published and (published_at is null or published_at<=now()));

-- A change log contains no content snapshots except rows needed for recovery.
-- No client can write the log or read the stored row data.
create table public.club_history (
 id uuid primary key default gen_random_uuid(),
 changed_at timestamptz not null default now(),
 actor text not null, entity text not null, event text not null, label text not null,
 removed jsonb, recovered_at timestamptz
);
alter table public.club_history enable row level security;
revoke all on public.club_history from public,anon,authenticated;
create index history_by_time on public.club_history(changed_at desc);
create function public.record_club_change() returns trigger language plpgsql security definer set search_path='' as $$
declare doc jsonb;
begin
 if auth.uid() is null and current_setting('role',true) is distinct from 'service_role' then return null; end if;
 doc:=case when tg_op='DELETE' then to_jsonb(old) else to_jsonb(new) end;
 insert into public.club_history(actor,entity,event,label,removed)
 values(coalesce(auth.jwt()->>'email','Import'),tg_table_name,tg_op,
 left(coalesce(doc->>'title',doc->>'name',doc->>'full_name',doc->>'key',doc->>'message',doc->>'caption',doc->>'public_id','Reading link'),160),
 case when tg_op='DELETE' and tg_table_name<>'admin_users' then doc end);
 return null;
end $$;
do $$
declare t text;
begin
 foreach t in array array['team_members','admin_users','sessions','blog_posts','problems','resources','roadmap_steps','roadmap_step_resources','radar_items','announcements','session_photos','site_settings'] loop
 execute format('create trigger log_change after insert or update or delete on public.%I for each row execute function public.record_club_change()',t);
 end loop;
end $$;
create function public.club_activity(deletions boolean default false)
 returns table(id uuid,changed_at timestamptz,actor text, entity text,event text,label text, recoverable boolean)
 language sql stable security definer set search_path='' as $$
 select h.id,h.changed_at,h.actor,h.entity,h.event,h.label,h.removed is not null
 from public.club_history h where public.is_club_admin()
 and (h.entity<>'admin_users' or public.club_role()='super_admin')
 and (not deletions or h.removed is not null) order by h.changed_at desc limit 100
$$;
create function public.restore_club_entry(change_id uuid) returns void
 language plpgsql security definer set search_path='' as $$
declare h public.club_history;
begin
 if not public.is_club_admin() then raise exception 'Access denied' using errcode='42501'; end if;
 select * into h from public.club_history where id=change_id and removed is not null for update;
 if not found or h.entity not in ('team_members','sessions','blog_posts','problems','resources','roadmap_steps','roadmap_step_resources','radar_items','announcements','session_photos','site_settings') then raise exception 'Not recoverable'; end if;
 if h.removed ? 'published' then
   h.removed:=h.removed||'{"published":false,"submitted":false}'::jsonb;
 elsif h.entity='radar_items' then h.removed:=h.removed||'{"status":"pending_review"}'::jsonb;
 elsif h.entity='announcements' then h.removed:=h.removed||'{"is_active":false}'::jsonb;
 end if;
 execute format('insert into public.%I select * from jsonb_populate_record(null::public.%I, $1)',h.entity,h.entity) using h.removed;
 update public.club_history set removed=null,recovered_at=now() where id=change_id;
end $$;
create function public.retained_media(asset text) returns boolean
 language sql stable security definer set search_path='' as $$
 select public.is_club_admin() and exists(select 1 from public.club_history h where h.removed is not null
 and asset in (h.removed->>'public_id',h.removed->>'avatar_public_id',h.removed->>'slides_pdf_public_id',h.removed->>'pdf_public_id',h.removed->>'cover_public_id'))
$$;
revoke all on function public.club_activity(boolean), public.restore_club_entry(uuid),public.retained_media(text) from public;
grant execute on function public.club_activity(boolean), public.restore_club_entry(uuid),public.retained_media(text) to authenticated;
commit;
