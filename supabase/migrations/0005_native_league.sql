begin;
-- The club's own weekly League. Nobody reads or writes these tables directly.
-- Every request goes through a function below, so an answer, an unopened question,
-- an email address or another student's work never reaches a browser by accident.

create table public.quant_members (
 -- The public identifier. The account identifier and email stay private.
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null unique references auth.users(id) on delete cascade,
 name text not null check(length(name) between 2 and 40 and name = btrim(name)
   and name !~ '[0-9<>@{}\\/]' and name !~ '[[:cntrl:]]'),
 hidden boolean not null default false,
 joined_at timestamptz not null default now()
);
create table public.quant_rounds (
 id uuid primary key default gen_random_uuid(),
 slug text not null unique check(slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug)<=80
   and slug not in ('coding','callback','drill')),
 kind text not null default 'weekly' check(kind in ('weekly','final')),
 title text not null check(length(title) between 1 and 100),
 season text not null check(length(season) between 1 and 60 and season=btrim(season)),
 opens_at timestamptz not null,
 closes_at timestamptz not null check(closes_at>opens_at),
 published boolean not null default false,
 -- Read out in the room. A final cannot be entered without it.
 code text check(length(code) between 4 and 20),
 created_at timestamptz not null default now(),
 check(not published or kind<>'final' or code is not null)
);
create unique index quant_one_final on public.quant_rounds(lower(season)) where kind='final';
create table public.quant_questions (
 id uuid primary key default gen_random_uuid(),
 round_id uuid not null references public.quant_rounds(id) on delete cascade,
 position int not null check(position between 1 and 12),
 title text not null check(length(title) between 1 and 100),
 topic text not null check(length(topic) between 1 and 60),
 kind text not null check(kind in ('number','single','multi')),
 -- A multiple of five keeps the 80% and 60% awards whole. Zero voids a question.
 points int not null check(points between 0 and 100 and points%5=0),
 statement_md text not null check(length(statement_md) between 1 and 6000),
 options jsonb not null default '[]' check(jsonb_typeof(options)='array'),
 answer jsonb not null,
 tolerance numeric not null default 0.001 check(tolerance>=0),
 -- [{"values":{"n":"3"},"answer":"7/8"}]. Each student keeps one version.
 variants jsonb not null default '[]' check(jsonb_typeof(variants)='array'),
 solution_md text not null default '' check(length(solution_md)<=12000),
 unique(round_id,position) deferrable initially deferred
);
create table public.quant_entries (
 round_id uuid not null references public.quant_rounds(id) on delete restrict,
 member_id uuid not null references public.quant_members(id) on delete cascade,
 entered_at timestamptz not null default now(),
 -- False for anyone who could see the answers when they entered.
 ranked boolean not null,
 primary key(round_id,member_id)
);
create table public.quant_attempts (
 id bigint generated always as identity primary key,
 question_id uuid not null references public.quant_questions(id) on delete restrict,
 member_id uuid not null references public.quant_members(id) on delete cascade,
 n int not null check(n between 1 and 3),
 variant int not null default 0,
 answer jsonb not null,
 confidence int check(confidence between 1 and 99),
 correct boolean not null,
 created_at timestamptz not null default now(),
 unique(question_id,member_id,n)
);
create index quant_attempts_member on public.quant_attempts(member_id);
create table public.quant_code_tries (
 round_id uuid not null references public.quant_rounds(id) on delete cascade,
 member_id uuid not null references public.quant_members(id) on delete cascade,
 n int not null default 1,
 primary key(round_id,member_id)
);

do $$ declare t text; begin
 foreach t in array array['quant_members','quant_rounds','quant_questions','quant_entries','quant_attempts','quant_code_tries'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('revoke all on public.%I from public,anon,authenticated,service_role',t);
  -- The weekly encrypted export reads each table through its own role.
  if exists(select from pg_catalog.pg_roles where rolname='quant_backup') then
   execute format('grant select on public.%I to quant_backup',t);
   execute format('create policy backup on public.%I for select to quant_backup using(true)',t);
  end if;
 end loop;
end $$;

-- Reading and marking answers -------------------------------------------------

create function public.quant_number(raw text) returns numeric
language plpgsql immutable set search_path='' as $$
declare
 t text:=regexp_replace(replace(raw,'−','-'),'\s','','g');
 digits constant text:='([0-9]{1,15}([.][0-9]{0,15})?|[.][0-9]{1,15})';
begin
 if t is null or t !~ ('^[+-]?'||digits||'(/'||digits||')?$') then return null; end if;
 if position('/' in t)=0 then return t::numeric; end if;
 if split_part(t,'/',2)::numeric=0 then return null; end if;
 return split_part(t,'/',1)::numeric/split_part(t,'/',2)::numeric;
end $$;
create function public.quant_tries(kind text) returns int
language sql immutable set search_path='' as $$
 select case kind when 'number' then 3 when 'multi' then 2 else 1 end
$$;
create function public.quant_earned(points int, attempt int) returns int
language sql immutable set search_path='' as $$ select coalesce(points*(6-attempt)/5,0) $$;
-- Stable for one student and question, and unrelated to their other questions.
create function public.quant_version(question uuid, member uuid, versions int) returns int
language sql immutable set search_path='' as $$
 select case when versions<2 or member is null then 0
  else ((hashtextextended(question::text||member::text,0) & 9223372036854775807)%versions)::int end
$$;
create function public.quant_fill(template text, variants jsonb, version int) returns text
language plpgsql immutable set search_path='' as $$
declare k text; v text;
begin
 for k,v in select key,value from jsonb_each_text(coalesce(variants->version->'values','{}')) loop
  template:=replace(template,'{{'||k||'}}',v);
 end loop;
 return template;
end $$;
create function public.quant_target(q public.quant_questions, version int) returns text
language sql immutable set search_path='' as $$
 select coalesce(q.variants->version->>'answer',q.answer#>>'{}')
$$;
-- Null means the answer could not be read. It never costs an attempt.
create function public.quant_grade(q public.quant_questions, version int, given jsonb) returns boolean
language plpgsql immutable set search_path='' as $$
begin
 if q.kind='number' then
  return abs(public.quant_number(given#>>'{}')-public.quant_number(public.quant_target(q,version)))
    <=q.tolerance+0.000000000001;
 end if;
 if jsonb_typeof(given) is distinct from 'array' then return null; end if;
 if jsonb_array_length(given) not between 1 and jsonb_array_length(q.options)
  or (q.kind='single' and jsonb_array_length(given)<>1)
  or exists(select from jsonb_array_elements(given) e where jsonb_typeof(e)<>'number'
    or e#>>'{}' !~ '^[0-9]{1,2}$' or (e#>>'{}')::int>=jsonb_array_length(q.options)) then return null; end if;
 return given @> q.answer and q.answer @> given;
end $$;

-- People ----------------------------------------------------------------------

-- Publishers can open every answer, so they play without a rank.
create function public.quant_staff(account uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select from public.admin_users a join auth.users u on lower(a.email)=lower(u.email)
  where u.id=account and a.role in ('super_admin','editor','convener'))
$$;
create function public.quant_eligible() returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select from auth.users u where u.id=auth.uid() and u.email_confirmed_at is not null
  and lower(u.email)=lower(auth.jwt()->>'email')
  and (lower(u.email) ~ '^[^@[:space:]]+@dau[.]ac[.]in$' or public.quant_staff(u.id)))
$$;
create view public.quant_marks as
 select q.round_id,q.id question_id,q.position,a.member_id,count(*)::int tries,
  min(a.n) filter(where a.correct) solved,
  public.quant_earned(q.points,min(a.n) filter(where a.correct)) earned
 from public.quant_attempts a join public.quant_questions q on q.id=a.question_id
 group by q.id,a.member_id;
revoke all on public.quant_marks from public,anon,authenticated,service_role;

create function public.quant_me() returns jsonb
language sql stable security definer set search_path='' as $$
 select jsonb_build_object(
  'eligible',public.quant_eligible(),'staff',public.quant_staff(auth.uid()),
  'id',m.id,'name',m.name,'hidden',coalesce(m.hidden,false),
  'rounds',coalesce((select jsonb_agg(jsonb_build_object('slug',r.slug,'ranked',e.ranked,
    'points',coalesce((select sum(k.earned) from public.quant_marks k where k.round_id=r.id and k.member_id=m.id),0),
    'played',exists(select from public.quant_marks k where k.round_id=r.id and k.member_id=m.id)) order by r.opens_at)
   from public.quant_entries e join public.quant_rounds r on r.id=e.round_id
   where e.member_id=m.id and r.published),'[]'),
  -- First answers only, and only once the round is over.
  'calibration',coalesce((select jsonb_agg(jsonb_build_object('said',c.confidence,'right',c.good,'total',c.total) order by c.confidence)
   from (select a.confidence,count(*) total,count(*) filter(where a.correct) good
    from public.quant_attempts a join public.quant_questions q on q.id=a.question_id join public.quant_rounds r on r.id=q.round_id
    where a.member_id=m.id and a.n=1 and a.confidence is not null and r.published and r.closes_at<=now()
    group by a.confidence) c),'[]'))
 from (select 1) one left join public.quant_members m on m.user_id=auth.uid()
$$;
create function public.quant_join(public_name text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare clean text:=regexp_replace(btrim(public_name),'\s+',' ','g');
begin
 if not public.quant_eligible() then return '{"error":"Use your verified @dau.ac.in account."}'; end if;
 if clean is null or length(clean) not between 2 and 40 or clean ~ '[0-9<>@{}\\/]' or clean ~ '[[:cntrl:]]' then
  return '{"error":"Use 2 to 40 letters. Leave out numbers and symbols."}';
 end if;
 insert into public.quant_members(user_id,name) values(auth.uid(),clean)
 on conflict(user_id) do update set name=excluded.name;
 return '{"ok":true}';
end $$;

-- Playing ---------------------------------------------------------------------

create function public.quant_enter(round_slug text, room_code text default null) returns jsonb
language plpgsql security definer set search_path='' as $$
declare r public.quant_rounds; m public.quant_members; used int;
begin
 if not public.quant_eligible() then return '{"error":"Use your verified @dau.ac.in account."}'; end if;
 select * into m from public.quant_members where user_id=auth.uid() for update;
 if not found then return '{"error":"Choose your public name first."}'; end if;
 select * into r from public.quant_rounds where slug=round_slug and published;
 if not found or clock_timestamp()<r.opens_at then return '{"error":"This round has not opened."}'; end if;
 if clock_timestamp()>=r.closes_at then return '{"error":"This round has closed."}'; end if;
 if exists(select from public.quant_entries where round_id=r.id and member_id=m.id) then return '{"ok":true}'; end if;
 if r.kind='final' then
  select n into used from public.quant_code_tries where round_id=r.id and member_id=m.id;
  if used>=8 then return '{"error":"Too many attempts. Ask a coordinator in the room."}'; end if;
  if upper(btrim(coalesce(room_code,'')))<>upper(btrim(r.code)) then
   insert into public.quant_code_tries(round_id,member_id) values(r.id,m.id)
   on conflict(round_id,member_id) do update set n=public.quant_code_tries.n+1;
   return '{"error":"That room code is not right."}';
  end if;
 end if;
 insert into public.quant_entries(round_id,member_id,ranked) values(r.id,m.id,not public.quant_staff(auth.uid()));
 return '{"ok":true}';
end $$;

create function public.quant_submit(question uuid, given jsonb, sure int default null) returns jsonb
language plpgsql security definer set search_path='' as $$
declare q public.quant_questions; r public.quant_rounds; m public.quant_members; e public.quant_entries;
 used int; version int; verdict boolean; allowed int;
begin
 if not public.quant_eligible() then return '{"error":"Sign in with your @dau.ac.in account."}'; end if;
 select * into m from public.quant_members where user_id=auth.uid();
 select * into q from public.quant_questions where id=question;
 select * into r from public.quant_rounds where id=q.round_id and published;
 -- Two tabs cannot spend the same attempt.
 select * into e from public.quant_entries where round_id=r.id and member_id=m.id for update;
 if e.round_id is null then return '{"error":"Open the round first."}'; end if;
 if clock_timestamp()<r.opens_at or clock_timestamp()>=r.closes_at then return '{"error":"This round has closed."}'; end if;
 if exists(select from public.quant_attempts where question_id=q.id and member_id=m.id and correct) then
  return '{"error":"You have already solved this one."}'; end if;
 select count(*) into used from public.quant_attempts where question_id=q.id and member_id=m.id;
 allowed:=public.quant_tries(q.kind);
 if used>=allowed then return '{"error":"No attempts left on this question."}'; end if;
 version:=public.quant_version(q.id,m.id,jsonb_array_length(q.variants));
 verdict:=public.quant_grade(q,version,given);
 if verdict is null then
  return jsonb_build_object('error',case when q.kind='number' then 'Enter a number or fraction, such as 0.875 or 7/8.' else 'Choose an option.' end);
 end if;
 if exists(select from public.quant_attempts a where a.question_id=q.id and a.member_id=m.id and
   case when q.kind='number' then public.quant_number(a.answer#>>'{}')=public.quant_number(given#>>'{}')
    else a.answer @> given and given @> a.answer end) then
  return '{"error":"You have already tried that answer. No attempt used."}';
 end if;
 insert into public.quant_attempts(question_id,member_id,n,variant,answer,confidence,correct)
 values(q.id,m.id,used+1,version,given,case when sure between 1 and 99 then sure end,verdict);
 if public.quant_staff(auth.uid()) then
  update public.quant_entries set ranked=false where round_id=r.id and member_id=m.id;
 end if;
 return jsonb_build_object('correct',verdict,'left',allowed-used-1,
  'earned',case when verdict then public.quant_earned(q.points,used+1) else 0 end);
end $$;

-- Pages -----------------------------------------------------------------------

-- Safe for signed-out visitors. Scores are listed only for people who may be ranked.
create function public.quant_home() returns jsonb
language sql stable security definer set search_path='' as $$
 with shown as (
  select r.*,r.opens_at<=now() started,r.closes_at<=now() closed from public.quant_rounds r where r.published
 ), eligible as (
  select e.round_id,e.member_id from public.quant_entries e join public.quant_members m on m.id=e.member_id
  where e.ranked and not m.hidden and not public.quant_staff(m.user_id)
 ), marks as (
  select k.* from public.quant_marks k join eligible e using(round_id,member_id)
 )
 select jsonb_build_object('now',now(),
  'rounds',coalesce((select jsonb_agg(jsonb_build_object(
    'slug',s.slug,'kind',s.kind,'title',s.title,'season',s.season,'opens_at',s.opens_at,'closes_at',s.closes_at,
    'questions',(select coalesce(jsonb_agg(jsonb_build_object('points',q.points,'kind',q.kind,
       'title',case when s.started then q.title end,'topic',case when s.started then q.topic end,
       'tried',case when s.closed then (select count(*) from marks k where k.question_id=q.id) end,
       'solved',case when s.closed then (select count(*) from marks k where k.question_id=q.id and k.solved is not null) end
      ) order by q.position),'[]') from public.quant_questions q where q.round_id=s.id),
    'scores',(select coalesce(jsonb_agg(p.line),'[]') from (
      select jsonb_build_object('id',k.member_id,'points',sum(k.earned),
       'marks',jsonb_object_agg(k.position,coalesce(k.solved,0))) line
      from marks k where s.closed and k.round_id=s.id group by k.member_id) p)
   ) order by s.opens_at desc) from shown s),'[]'),
  'players',coalesce((select jsonb_object_agg(m.id,m.name) from public.quant_members m
    where exists(select from marks k join shown s on s.id=k.round_id where s.closed and k.member_id=m.id)),'{}'))
$$;

create function public.quant_round(round_slug text) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare r public.quant_rounds; me uuid; closed boolean; inside boolean;
begin
 select * into r from public.quant_rounds where slug=round_slug and published;
 if not found then return null; end if;
 if auth.uid() is not null then select id into me from public.quant_members where user_id=auth.uid(); end if;
 closed:=r.closes_at<=now();
 inside:=me is not null and exists(select from public.quant_entries where round_id=r.id and member_id=me);
 return jsonb_build_object('slug',r.slug,'kind',r.kind,'title',r.title,'season',r.season,
  'opens_at',r.opens_at,'closes_at',r.closes_at,'now',now(),'entered',inside,
  'questions',case when closed or (inside and r.opens_at<=now()) then (
   select coalesce(jsonb_agg(jsonb_build_object('id',q.id,'title',q.title,'topic',q.topic,'kind',q.kind,'points',q.points,
     'statement',public.quant_fill(q.statement_md,q.variants,v.i),'options',q.options,'tolerance',q.tolerance,
     'tries',public.quant_tries(q.kind),'personal',jsonb_array_length(q.variants)>1,
     'mine',coalesce((select jsonb_agg(jsonb_build_object('n',a.n,'answer',a.answer,'correct',a.correct,'sure',a.confidence) order by a.n)
       from public.quant_attempts a where a.question_id=q.id and a.member_id=me),'[]'),
     'answer',case when closed then case when q.kind='number' then to_jsonb(public.quant_target(q,v.i)) else q.answer end end,
     'solution',case when closed then public.quant_fill(q.solution_md,q.variants,v.i) end) order by q.position),'[]')
   from public.quant_questions q
   cross join lateral (select public.quant_version(q.id,me,jsonb_array_length(q.variants)) i) v
   where q.round_id=r.id) end);
end $$;

-- Coordinators ----------------------------------------------------------------

create function public.quant_log(label text, event text) returns void
language sql security definer set search_path='' as $$
 insert into public.club_history(actor,entity,event,label)
 values(coalesce(auth.jwt()->>'email','System'),'quant_league',event,left(label,160))
$$;
create function public.quant_admin() returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
 if not public.is_club_admin() then raise exception 'Access denied' using errcode='42501'; end if;
 return jsonb_build_object('now',now(),
  'rounds',coalesce((select jsonb_agg(to_jsonb(r)-'created_at'||jsonb_build_object(
    'entered',(select count(*) from public.quant_entries e where e.round_id=r.id),
    'questions',(select coalesce(jsonb_agg(to_jsonb(q)-'round_id'-'position' order by q.position),'[]')
      from public.quant_questions q where q.round_id=r.id)) order by r.opens_at desc) from public.quant_rounds r),'[]'),
  'players',coalesce((select jsonb_agg(jsonb_build_object('id',m.id,'name',m.name,'email',u.email,'hidden',m.hidden,
    'staff',public.quant_staff(m.user_id),
    'rounds',(select count(distinct k.round_id) from public.quant_marks k where k.member_id=m.id)) order by lower(m.name))
   from public.quant_members m join auth.users u on u.id=m.user_id),'[]'));
end $$;

create function public.quant_check(q public.quant_questions) returns text
language plpgsql immutable set search_path='' as $$
declare size int:=jsonb_array_length(q.options); names text[]; v jsonb; i int; body text;
begin
 if q.kind='number' then
  if jsonb_array_length(q.variants)=0 then
   if public.quant_number(q.answer#>>'{}') is null then return 'needs a number or fraction as its answer'; end if;
   return null;
  end if;
  if jsonb_array_length(q.variants)>40 then return 'has more than 40 versions'; end if;
  for i in 0..jsonb_array_length(q.variants)-1 loop
   v:=q.variants->i;
   if jsonb_typeof(v->'values') is distinct from 'object' or public.quant_number(v->>'answer') is null then
    return 'has an incomplete version '||(i+1); end if;
   body:=public.quant_fill(q.statement_md||q.solution_md,q.variants,i);
   if body ~ '\{\{[a-z][a-z0-9_]*\}\}' then return 'uses a value that version '||(i+1)||' does not set'; end if;
  end loop;
  return null;
 end if;
 if jsonb_array_length(q.variants)>0 then return 'can only have versions if its answer is a number'; end if;
 if size not between 2 and 8 or exists(select from jsonb_array_elements(q.options) o
   where jsonb_typeof(o)<>'string' or btrim(o#>>'{}')='') then return 'needs two to eight options'; end if;
 if public.quant_grade(q,0,q.answer) is not true then return 'needs its correct option marked'; end if;
 return null;
end $$;

-- Save a round and all its questions together. Correcting an answer regrades every attempt.
create function public.quant_save(doc jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare r public.quant_rounds; q public.quant_questions; old public.quant_questions; item jsonb;
 i int:=0; begun boolean:=false; problem text; kept uuid[]:='{}'; changed int:=0; total int;
begin
 if not public.is_club_admin() then raise exception 'Access denied' using errcode='42501'; end if;
 total:=coalesce(jsonb_array_length(doc->'questions'),0);
 if doc->>'id' is not null then
  select * into r from public.quant_rounds where id=(doc->>'id')::uuid for update;
  if not found then return '{"error":"This round no longer exists."}'; end if;
  begun:=exists(select from public.quant_entries where round_id=r.id);
  if begun and (r.kind<>doc->>'kind' or total<>(select count(*) from public.quant_questions where round_id=r.id)) then
   return '{"error":"Students have opened this round. Its type and number of questions are fixed."}'; end if;
 end if;
 if (doc->>'published')::boolean then
  if doc->>'kind'='weekly' and total<>3 then return '{"error":"A weekly round needs exactly three questions before you publish it."}'; end if;
  if total=0 then return '{"error":"Add a question before you publish this round."}'; end if;
  if doc->>'kind'='final' and nullif(btrim(doc->>'code'),'') is null then
   return '{"error":"Set a room code before you publish the final."}'; end if;
 end if;
 if (doc->>'closes_at')::timestamptz<=(doc->>'opens_at')::timestamptz then return '{"error":"The round must close after it opens."}'; end if;
 begin
  if r.id is null then
   insert into public.quant_rounds(slug,kind,title,season,opens_at,closes_at,published,code)
   values(doc->>'slug',doc->>'kind',doc->>'title',btrim(doc->>'season'),(doc->>'opens_at')::timestamptz,(doc->>'closes_at')::timestamptz,
    (doc->>'published')::boolean,nullif(btrim(doc->>'code'),'')) returning * into r;
   perform public.quant_log(r.title,'INSERT');
  else
   update public.quant_rounds set slug=doc->>'slug',kind=doc->>'kind',title=doc->>'title',season=btrim(doc->>'season'),
    opens_at=(doc->>'opens_at')::timestamptz,closes_at=(doc->>'closes_at')::timestamptz,
    published=(doc->>'published')::boolean,code=nullif(btrim(doc->>'code'),'') where id=r.id returning * into r;
   perform public.quant_log(r.title,'UPDATE');
  end if;
  for item in select value from jsonb_array_elements(coalesce(doc->'questions','[]')) loop
   i:=i+1;
   old:=null;
   if item->>'id' is not null then
    select * into old from public.quant_questions where id=(item->>'id')::uuid and round_id=r.id; end if;
   if begun and old.id is null then raise exception 'league:Students have opened this round. Its questions are fixed.'; end if;
   q:=jsonb_populate_record(null::public.quant_questions,item||jsonb_build_object(
     'id',coalesce(old.id,gen_random_uuid()),'round_id',r.id,'position',i));
   if q.options is null then q.options:='[]'; end if;
   if q.variants is null then q.variants:='[]'; end if;
   if q.tolerance is null then q.tolerance:=0.001; end if;
   if q.solution_md is null then q.solution_md:=''; end if;
   problem:=public.quant_check(q);
   if problem is null and r.published and btrim(q.solution_md)='' then problem:='needs a written solution'; end if;
   if problem is not null then raise exception 'league:Question % %.',i,problem; end if;
   if begun and (q.kind<>old.kind or jsonb_array_length(q.options)<>jsonb_array_length(old.options)
     or (select jsonb_agg(v->'values') from jsonb_array_elements(q.variants) v)
        is distinct from (select jsonb_agg(v->'values') from jsonb_array_elements(old.variants) v)) then
    raise exception 'league:Students have seen question %. You can correct its wording, answer and points, but not its type, options or version numbers.',i;
   end if;
   if old.id is null then insert into public.quant_questions select q.*;
   else
    update public.quant_questions set position=q.position,title=q.title,topic=q.topic,kind=q.kind,points=q.points,
     statement_md=q.statement_md,options=q.options,answer=q.answer,tolerance=q.tolerance,variants=q.variants,solution_md=q.solution_md
    where id=q.id;
    with again as (
     update public.quant_attempts a set correct=coalesce(public.quant_grade(q,a.variant,a.answer),false)
     where a.question_id=q.id and a.correct<>coalesce(public.quant_grade(q,a.variant,a.answer),false) returning 1)
    select changed+count(*) into changed from again;
   end if;
   kept:=kept||q.id;
  end loop;
  delete from public.quant_questions where round_id=r.id and id<>all(kept);
 exception
  when unique_violation then return '{"error":"That address is taken, or this season already has a final."}';
  when check_violation or not_null_violation or invalid_text_representation or numeric_value_out_of_range then
   return '{"error":"Check the title, address, dates and points. Points go up in fives."}';
  when raise_exception then
   if sqlerrm like 'league:%' then return jsonb_build_object('error',substr(sqlerrm,8)); end if;
   raise;
 end;
 if changed>0 then perform public.quant_log('Regraded '||changed||' answers in '||r.title,'UPDATE'); end if;
 return jsonb_build_object('id',r.id,'slug',r.slug,'regraded',changed);
end $$;
create function public.quant_remove(target uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare label text;
begin
 if not public.is_club_admin() then raise exception 'Access denied' using errcode='42501'; end if;
 if exists(select from public.quant_entries where round_id=target) then
  return '{"error":"Students have opened this round. Unpublish it instead, so their scores are kept."}'; end if;
 delete from public.quant_rounds where id=target returning title into label;
 if label is null then return '{"error":"This round no longer exists."}'; end if;
 perform public.quant_log(label,'DELETE');
 return '{"ok":true}';
end $$;
create function public.quant_moderate(target uuid, public_name text, conceal boolean) returns jsonb
language plpgsql security definer set search_path='' as $$
declare clean text:=regexp_replace(btrim(public_name),'\s+',' ','g');
begin
 if not public.is_club_admin() then raise exception 'Access denied' using errcode='42501'; end if;
 update public.quant_members set name=clean,hidden=conceal where id=target;
 if not found then return '{"error":"This player no longer exists."}'; end if;
 perform public.quant_log('Player '||clean||case when conceal then ' hidden' else '' end,'UPDATE');
 return '{"ok":true}';
exception when check_violation or not_null_violation then
 return '{"error":"Use 2 to 40 letters. Leave out numbers and symbols."}';
end $$;
-- "Echo" marks a wrong answer that is right for somebody else's version of the question.
create function public.quant_report(target uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
 if not public.is_club_admin() then raise exception 'Access denied' using errcode='42501'; end if;
 return coalesce((select jsonb_agg(line order by (line->>'points')::int desc,line->>'name') from (
  select jsonb_build_object('name',m.name,'email',u.email,'ranked',e.ranked and not m.hidden and not public.quant_staff(m.user_id),
   'entered_at',e.entered_at,
   'points',coalesce((select sum(k.earned) from public.quant_marks k where k.round_id=target and k.member_id=m.id),0),
   'attempts',coalesce((select jsonb_agg(jsonb_build_object('question',q.position,'n',a.n,'answer',a.answer,'correct',a.correct,
     'sure',a.confidence,'at',a.created_at,'version',a.variant+1,
     'echo',not a.correct and q.kind='number' and exists(select from generate_series(0,jsonb_array_length(q.variants)-1) o
       where o<>a.variant and public.quant_grade(q,o,a.answer))) order by q.position,a.n)
    from public.quant_attempts a join public.quant_questions q on q.id=a.question_id
    where q.round_id=target and a.member_id=m.id),'[]')) line
  from public.quant_entries e join public.quant_members m on m.id=e.member_id join auth.users u on u.id=m.user_id
  where e.round_id=target) x),'[]');
end $$;

-- Supabase grants new functions to its API roles by default. Start from nothing.
do $$ declare f regprocedure; begin
 for f in select p.oid::regprocedure from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid=p.pronamespace
  where n.nspname='public' and p.proname like 'quant\_%' loop
  execute format('revoke all on function %s from public,anon,authenticated,service_role',f);
 end loop;
end $$;
grant execute on function public.quant_home(),public.quant_round(text) to anon,authenticated;
grant execute on function public.quant_me(),public.quant_join(text),public.quant_enter(text,text),
 public.quant_submit(uuid,jsonb,int),public.quant_admin(),public.quant_save(jsonb),public.quant_remove(uuid),
 public.quant_moderate(uuid,text,boolean),public.quant_report(uuid) to authenticated;
commit;
