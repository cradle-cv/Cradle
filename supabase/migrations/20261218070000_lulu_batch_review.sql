-- Only the teacher-authenticated server constructs changes. Lock in stable order.
create or replace function public.lulu_batch_review(p_owner text, p_task uuid, p_changes jsonb)
returns integer language plpgsql security invoker set search_path = '' as $$
declare n integer;
begin
  if jsonb_typeof(p_changes) is distinct from 'array' or jsonb_array_length(p_changes)=0 then
    raise exception 'No grade changes';
  end if;
  perform 1 from public.xx_studio_items where id=p_task and owner_name=p_owner and kind='作业' for share;
  if not found then raise exception 'No matching assignment'; end if;
  perform w.id from public.xx_studio_work w
    join jsonb_to_recordset(p_changes) as c(id uuid) on c.id=w.id
    where w.task=p_task order by w.id for update of w;
  update public.xx_studio_work w set result=c.next
    from jsonb_to_recordset(p_changes) as c(id uuid, previous jsonb, next jsonb)
    where w.task=p_task and w.id=c.id and w.result=c.previous
      and jsonb_typeof(c.next->'score')='number' and (c.next->>'score')::numeric between 0 and 100
      and c.next->>'reviewVersion' is not null;
  get diagnostics n = row_count;
  if n<>jsonb_array_length(p_changes) then raise exception 'Stale or inconsistent grades'; end if;
  return n;
end $$;
revoke all on function public.lulu_batch_review(text,uuid,jsonb) from public,anon,authenticated;
grant execute on function public.lulu_batch_review(text,uuid,jsonb) to service_role;
