create table public.sessions(code text primary key check(code ~ '^[A-Z0-9]{6}$'),owner uuid not null references auth.users(id),created timestamptz default now(),v bigint not null default 0,data jsonb not null);
create index on public.sessions(owner,created desc);
alter table public.sessions enable row level security;
revoke all on public.sessions from anon,authenticated;
grant all on public.sessions to service_role;
create table public.wave_ticks(code text primary key references public.sessions on delete cascade,v bigint not null);
alter table public.wave_ticks enable row level security;
grant select on public.wave_ticks to authenticated;
grant all on public.wave_ticks to service_role;
create function public.wave_member(cid text) returns boolean stable security definer set search_path = public language sql as $$ select exists(select 1 from public.sessions where code=cid and (owner=auth.uid() or (data->'people') ? auth.uid()::text)) $$;
create policy enrolled on public.wave_ticks for select to authenticated using(public.wave_member(code));
alter publication supabase_realtime add table public.wave_ticks;
create function public.save_wave(cid text,expected bigint,body jsonb) returns boolean language plpgsql as $$
begin
 update public.sessions set data=body,v=v+1 where code=cid and v=expected;
 if not found then return false; end if;
 insert into public.wave_ticks values(cid,expected+1) on conflict(code) do update set v=excluded.v;
 return true;
end $$;
revoke all on function public.save_wave from public,anon,authenticated;
grant execute on function public.save_wave to service_role;
create table public.wave_presence(code text references public.sessions on delete cascade,student uuid references auth.users on delete cascade,tab uuid,seen bigint not null,primary key(code,student,tab));
alter table public.wave_presence enable row level security;
revoke all on public.wave_presence from anon,authenticated;
grant all on public.wave_presence to service_role;
