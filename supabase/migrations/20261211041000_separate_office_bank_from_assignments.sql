create table public.lulu_office_bank (
 id uuid primary key default gen_random_uuid(), owner_name text not null, title text not null, body text not null, answer jsonb not null, bank_revision int not null default 0, bank_deleted_at timestamptz, created_at timestamptz not null default now(), builtin text);
alter table public.lulu_office_bank enable row level security;
revoke all on public.lulu_office_bank from public,anon,authenticated;
grant select, insert, update on public.lulu_office_bank to service_role;
alter table public.xx_studio_items add column office_bank_id uuid references public.lulu_office_bank(id);
create index xx_studio_items_office_bank_idx on public.xx_studio_items(office_bank_id);
create index lulu_office_bank_owner_idx on public.lulu_office_bank(owner_name);
do $$ declare rec record; bid uuid; begin
 for rec in select owner_name,body,answer,(array_agg(title order by (bank_deleted_at is null) desc,created_at,id))[1] title,min(created_at) dt,case when bool_and(bank_deleted_at is not null) then max(bank_deleted_at) end del,array_agg(id) ids from public.xx_studio_items where kind='作业' group by owner_name,body,answer loop
 insert into public.lulu_office_bank(owner_name,title,body,answer,created_at,bank_deleted_at,builtin) values(rec.owner_name,rec.title,rec.body,rec.answer,rec.dt,rec.del,rec.answer->>'source') returning id into bid;
 update public.xx_studio_items set office_bank_id=bid where id=any(rec.ids);
 end loop;end $$;
create function public.lulu_link_legacy_assignment() returns trigger language plpgsql security definer set search_path='' as $$ begin
 if new.kind='作业' and new.office_bank_id is null then
 select b.id into new.office_bank_id from public.lulu_office_bank b where b.owner_name=new.owner_name and b.body=new.body and b.answer=new.answer and b.bank_deleted_at is null order by b.created_at limit 1;
 if new.office_bank_id is null then insert into public.lulu_office_bank(owner_name,title,body,answer,builtin) values(new.owner_name,new.title,new.body,new.answer,new.answer->>'source') returning id into new.office_bank_id; end if;
 end if;return new;end $$;
revoke all on function public.lulu_link_legacy_assignment() from public,anon,authenticated;
create trigger lulu_link_legacy_assignment before insert on public.xx_studio_items for each row execute function public.lulu_link_legacy_assignment();