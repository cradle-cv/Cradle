-- Office class history. One row per class in the overview, one row per
-- submission within a selected class. Empty string explicitly means unlinked.
create function public.aistudy_dash_office(p_token text, p_cls text default null)
returns jsonb
language plpgsql stable security definer
set search_path = ''
as $fn$
declare
  teacher text := public.aistudy_admin_writer(p_token);
begin
  if teacher is null then raise exception 'unauthorized' using errcode='42501'; end if;
  if p_cls is null then
    return (
      select coalesce(jsonb_agg(to_jsonb(c) order by c.latest desc,c.cls),'[]'::jsonb)
      from (
        select coalesce(nullif(btrim(s.cls),''),'') cls, count(distinct i.id) tasks,
               count(distinct s.id) students, count(*) submissions, max(w.created_at) latest
        from public.xx_studio_items i
        join public.xx_studio_work w on w.task=i.id
        left join public.aistudy_students s on s.id=w.registered_student_id
        where i.owner_name=teacher and i.kind='作业' and i.office_bank_id is not null
          and i.bank_deleted_at is null
        group by 1
      ) c
    );
  end if;
  return (
    with scoped as materialized (
      select i.id task,i.title,i.created_at published, w.id,w.created_at,s.id registered_student_id,
             coalesce(nullif(w.student_name,''),s.name) student_name,s.sno,w.result r
      from public.xx_studio_items i
      join public.xx_studio_work w on w.task=i.id
      left join public.aistudy_students s on s.id=w.registered_student_id
      where i.owner_name=teacher and i.kind='作业' and i.office_bank_id is not null
        and i.bank_deleted_at is null and coalesce(nullif(btrim(s.cls),''),'')=p_cls
    ), history as (
      select task,title,published, jsonb_agg(jsonb_build_object(
        'id',id,'created_at',created_at,'registered_student_id',registered_student_id,
        'student_name',student_name,'sno',sno,
        'result',jsonb_build_object('score',r->'score','pending',r->'pending',
          'teacherPriorityAt',r->'teacherPriorityAt',
          'details',case when jsonb_typeof(r->'details')='array' then (
            select jsonb_agg(jsonb_build_object('label',left(d->>'label',180),
              'matched',d->'matched','total',d->'total','pending',d->'pending',
              'unit',d->'unit','ratio',d->'ratio') order by position)
            from jsonb_array_elements(r->'details') with ordinality as parts(d,position)
          ) end)
        ) order by created_at desc,id desc) as attempts
      from scoped group by task,title,published
    )
    select coalesce(jsonb_agg(to_jsonb(h) order by published desc,task),'[]'::jsonb) from history h
  );
end
$fn$;
revoke all on function public.aistudy_dash_office(text,text) from public;
grant execute on function public.aistudy_dash_office(text,text) to anon, authenticated, service_role;
