create table public.attic_worlds (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null unique references public.users(id) on delete cascade,
 name text not null check(char_length(name) between 1 and 24),
 story text not null default '' check(char_length(story)<=120),
 terrain int not null check(terrain between 0 and 4),
 hue int not null check(hue between 0 and 359),
 seed int not null check(seed between 0 and 999999),
 rings boolean not null default false,
 moons int not null check(moons between 0 and 3),
 shared boolean not null default false,
 updated_at timestamptz not null default now()
);
alter table public.attic_worlds enable row level security;
revoke all on public.attic_worlds from public,anon,authenticated;
grant select,insert,update on public.attic_worlds to service_role;