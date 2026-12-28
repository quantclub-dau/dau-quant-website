begin;
-- A round holds one to twelve questions. Coordinators can add more while it is open.
-- Questions that students may have seen still cannot be removed or change type.
-- This replaces one function. It changes no stored data, and the function keeps its permissions.

-- Save a round and all its questions together. Correcting an answer regrades every attempt.
create or replace function public.quant_save(doc jsonb) returns jsonb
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
  if begun and r.kind<>doc->>'kind' then
   return '{"error":"Students have opened this round. Its type is fixed."}'; end if;
  if begun and exists(select from public.quant_questions x where x.round_id=r.id and not exists(
    select from jsonb_array_elements(doc->'questions') given where given->>'id'=x.id::text)) then
   return '{"error":"Students have opened this round. You can add questions, but not remove them. Set points to 0 to cancel one."}'; end if;
  -- The stored closing time decides, because the solutions are public from then on.
  if begun and r.closes_at<=now() and total>(select count(*) from public.quant_questions where round_id=r.id) then
   return '{"error":"This round has closed. Put new questions in the next round."}'; end if;
 end if;
 if total>12 then return '{"error":"A round can hold up to 12 questions."}'; end if;
 if (doc->>'published')::boolean then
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
   q:=jsonb_populate_record(null::public.quant_questions,item||jsonb_build_object(
     'id',coalesce(old.id,gen_random_uuid()),'round_id',r.id,'position',i));
   if q.options is null then q.options:='[]'; end if;
   if q.variants is null then q.variants:='[]'; end if;
   if q.tolerance is null then q.tolerance:=0.001; end if;
   if q.solution_md is null then q.solution_md:=''; end if;
   problem:=public.quant_check(q);
   if problem is null and r.published and btrim(q.solution_md)='' then problem:='needs a written solution'; end if;
   if problem is not null then raise exception 'league:Question % %.',i,problem; end if;
   if begun and old.id is not null and (q.kind<>old.kind or jsonb_array_length(q.options)<>jsonb_array_length(old.options)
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
commit;
