-- Separate gate, no change to prior model selection, limits or locked assignments.
set local lock_timeout='4s';
alter table public.lulu_ai_gate drop constraint lulu_ai_gate_id_check,
  add constraint lulu_ai_gate_id_check check (id in (1,2,3,4));
insert into public.lulu_ai_gate(id) values(4) on conflict do nothing;
alter table public.cradle_ai_hub_settings drop constraint cradle_ai_hub_settings_default_model_check,
  add constraint cradle_ai_hub_settings_default_model_check check(default_model in ('glm-4.7-flash','glm-4.5-flash','deepseek-flash','doubao-seed-2-0-mini-260428')),
  add column seed_chat_limit integer not null default 0 check(seed_chat_limit between 0 and 100000),
  add column seed_chat_day date,
  add column seed_chat_calls integer not null default 0;
-- Paid public tutoring is opt-in. Reserve once per attempted stream across instances.
create or replace function public.cradle_reserve_seed_chat() returns boolean
language plpgsql set search_path='' as $$
declare today date := (now() at time zone 'Asia/Shanghai')::date;
begin
 update public.cradle_ai_hub_settings
 set seed_chat_calls=case when seed_chat_day=today then seed_chat_calls+1 else 1 end,seed_chat_day=today
 where id=1 and seed_chat_limit>0 and (seed_chat_day is distinct from today or seed_chat_calls<seed_chat_limit);
 return found;
end;$$;
revoke execute on function public.cradle_reserve_seed_chat() from public,anon,authenticated;
grant execute on function public.cradle_reserve_seed_chat() to service_role;
CREATE OR REPLACE FUNCTION public.cradle_ai_hub_apply_model(p_bank uuid, p_revision integer, p_model text, p_include_published boolean, p_admin text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
declare b public.lulu_office_bank%rowtype; a public.cradle_ai_hub_validations%rowtype; s public.cradle_ai_hub_validations%rowtype; old_sig text; next_answer jsonb; n int:=0;
begin
 if p_model not in ('glm-4.7-flash','glm-4.5-flash','deepseek-flash','doubao-seed-2-0-mini-260428') then raise exception 'unsupported model'; end if;
 select * into b from public.lulu_office_bank where id=p_bank and bank_revision=p_revision and bank_deleted_at is null for update;
 if not found then raise exception '题库已变更，请刷新'; end if;
 old_sig:=b.answer->'aiCalibration'->>'signature';
 select * into a from public.cradle_ai_hub_validations where bank_id=p_bank and bank_revision=p_revision and model=p_model and stage='reference' and checked_at>now()-interval '24 hours';
 select * into s from public.cradle_ai_hub_validations where bank_id=p_bank and bank_revision=p_revision and model=p_model and stage='source' and checked_at>now()-interval '24 hours';
 if old_sig is null or a.old_signature is distinct from old_sig or s.old_signature is distinct from old_sig or a.new_signature is distinct from s.new_signature or a.new_signature is null or a.auto_total is distinct from s.auto_total or a.auto_total<=0 or a.pending<>100-a.auto_total or s.pending<>100-a.auto_total or a.score<a.auto_total*.9 or s.score>a.auto_total*.75 or a.score-s.score<a.auto_total*.15 then raise exception '新模型未通过本题的完整对照试评'; end if;
 perform 1 from public.lulu_ai_gate order by id for update;
 if exists(select 1 from public.lulu_ai_gate where lease_until>now()) then raise exception '有评分正在进行，请稍后切换'; end if;
 next_answer:=jsonb_set(jsonb_set(b.answer,'{gradingModel}',to_jsonb(p_model)),'{aiCalibration}',jsonb_build_object('signature',a.new_signature,'passed',true,'method','hub-validated','referenceScore',a.score,'sourceScore',s.score,'autoTotal',a.auto_total,'at',now(),'approvedBy',p_admin,'previousModel',coalesce(b.answer->>'gradingModel','glm-4.7-flash')));
 update public.lulu_office_bank set answer=next_answer,bank_revision=bank_revision+1 where id=p_bank;
 if p_include_published then
 update public.xx_studio_items t set answer=jsonb_set(jsonb_set(t.answer,'{gradingModel}',to_jsonb(p_model)),'{aiCalibration}',next_answer->'aiCalibration')
 where t.office_bank_id=p_bank and t.kind='作业' and t.bank_deleted_at is null and t.answer->'aiCalibration'->>'signature'=old_sig
 and t.answer->'criteria'=b.answer->'criteria' and t.answer->'sourceDoc'=b.answer->'sourceDoc' and t.answer->'masterDoc'=b.answer->'masterDoc'
 and t.answer->>'gradingProfile'=b.answer->>'gradingProfile' and t.answer->>'gradingRequirements' is not distinct from b.answer->>'gradingRequirements'
 and exists(select 1 from public.xx_studio_work w where w.task=t.id and exists(select 1 from jsonb_array_elements(case when jsonb_typeof(w.result->'details')='array' then w.result->'details' else '[]'::jsonb end) d where d->>'pending'='true' and d->>'smartPending'='true' and coalesce(d->>'teacherMarked','false')<>'true'));
 get diagnostics n=row_count;
 end if;
 insert into public.cradle_ai_hub_events(module,model,purpose,status) values('lulu',p_model,'model_upgrade','ok');
 return jsonb_build_object('bank_revision',p_revision+1,'published_tasks',n,'model',p_model);
end; $function$;
CREATE OR REPLACE FUNCTION public.cradle_ai_hub_next(p_task uuid DEFAULT NULL::uuid, p_auto boolean DEFAULT true)
 RETURNS TABLE(work_id uuid, task_id uuid)
 LANGUAGE sql
 SET search_path TO 'public'
AS $function$
select w.id,w.task from public.xx_studio_work w join public.xx_studio_items t on t.id=w.task join public.cradle_ai_hub_settings s on s.id=1
left join public.lulu_ai_gate g on g.id=case coalesce(t.answer->>'gradingModel','glm-4.7-flash') when 'glm-4.7-flash' then 1 when 'glm-4.5-flash' then 2 when 'deepseek-flash' then 3 when 'doubao-seed-2-0-mini-260428' then 4 end
where t.kind='作业' and t.bank_deleted_at is null and t.answer->>'gradingProfile' in ('strict','standard','loose','visual') and (p_task is null or w.task=p_task)
and exists(select 1 from jsonb_array_elements(case when jsonb_typeof(w.result->'details')='array' then w.result->'details' else '[]'::jsonb end) d where d->>'pending'='true' and d->>'smartPending'='true' and coalesce(d->>'teacherMarked','false')<>'true' and (not p_auto or d->'checks'->0->>'where'='AI评分服务'))
and (not p_auto or (s.auto_enabled and (g.id in (1,2) or (s.paid_auto_enabled and (g.id=4 or g.usage_month is distinct from date_trunc('month',now() at time zone 'UTC')::date or g.month_calls<100))) and coalesce((w.result->>'aiRetryAttempts')::int,0)<8 and coalesce((w.result->>'aiRetryAt')::timestamptz,'-infinity')<=now() and g.cooldown_until<=now() and g.lease_until<=now()))
order by case when w.task=s.priority_task then 0 else 1 end,coalesce(w.result->>'aiRetryAt',''),w.created_at,w.id limit 1;
$function$;
CREATE OR REPLACE FUNCTION public.lulu_ai_claim_model(p_token uuid, p_model text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
declare g public.lulu_ai_gate%rowtype; gid integer; mon date:=date_trunc('month',now() at time zone 'UTC')::date;
begin
 gid:=case p_model when 'glm-4.7-flash' then 1 when 'glm-4.5-flash' then 2 when 'deepseek-flash' then 3 when 'doubao-seed-2-0-mini-260428' then 4 else 0 end;
 if gid=0 then return jsonb_build_object('ok',false,'code','invalid_model'); end if;
 select * into g from public.lulu_ai_gate where id=gid for update;
 if g.cooldown_until>clock_timestamp() then return jsonb_build_object('ok',false,'code','cooldown','until',g.cooldown_until,'provider_code',g.provider_code); end if;
 if g.lease_until>clock_timestamp() then return jsonb_build_object('ok',false,'code','busy','until',g.lease_until); end if;
 if gid=3 and g.usage_month=mon and g.month_calls>=100 then return jsonb_build_object('ok',false,'code','budget'); end if;
 update public.lulu_ai_gate set lease_token=p_token,lease_until=clock_timestamp()+interval '90 seconds',usage_month=mon,month_calls=case when usage_month=mon then month_calls+1 else 1 end where id=gid;
 return jsonb_build_object('ok',true);
end; $function$;
CREATE OR REPLACE FUNCTION public.lulu_ai_release_model(p_token uuid, p_model text, p_code text, p_provider_code text, p_cooldown integer)
 RETURNS boolean
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
begin
 update public.lulu_ai_gate set lease_token=null,lease_until='-infinity',cooldown_until=greatest(cooldown_until,clock_timestamp()+make_interval(secs=>least(3600,greatest(0,coalesce(p_cooldown,0))))),last_code=p_code,provider_code=p_provider_code where id=case p_model when 'glm-4.7-flash' then 1 when 'glm-4.5-flash' then 2 when 'deepseek-flash' then 3 when 'doubao-seed-2-0-mini-260428' then 4 else 0 end and lease_token=p_token;
 return found;
end; $function$;
notify pgrst,'reload schema';
