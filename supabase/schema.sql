-- Run once from the owner's Supabase SQL editor.
begin;
create table if not exists public.workshop_members (
  user_id uuid primary key references auth.users(id) on delete cascade
);
create table if not exists public.workshop_state (
  id integer primary key check (id=1),
  revision bigint not null default 0 check (revision>=0),
  state jsonb not null check (jsonb_typeof(state)='object')
);
alter table public.workshop_members enable row level security;
alter table public.workshop_state enable row level security;
revoke all on public.workshop_members from anon, authenticated;
revoke all on public.workshop_state from anon, authenticated;
grant select on public.workshop_members to authenticated;
grant select, update (revision,state) on public.workshop_state to authenticated;
create policy "membership self" on public.workshop_members for select to authenticated using (user_id=(select auth.uid()));
create policy "team read" on public.workshop_state for select to authenticated using (exists(select 1 from public.workshop_members m where m.user_id=(select auth.uid())));
create policy "team update" on public.workshop_state for update to authenticated using (exists(select 1 from public.workshop_members m where m.user_id=(select auth.uid()))) with check (exists(select 1 from public.workshop_members m where m.user_id=(select auth.uid())));
create or replace function public.check_workshop_update() returns trigger language plpgsql set search_path = '' as $$
begin
 if new.revision<>old.revision+1 then raise exception 'invalid revision'; end if;
 if not (new.state ?& array['workers','attendance','adjustments','items','moves','cash','payments']) then raise exception 'missing state'; end if;
 if exists (select 1 from unnest(array['workers','attendance','adjustments','items','moves','cash','payments']) k where jsonb_typeof(new.state->k)<>'array') then raise exception 'invalid state'; end if;
 return new;
end;
$$;
create trigger workshop_state_guard before update on public.workshop_state for each row execute function public.check_workshop_update();
commit;
-- Add confirmed user IDs from Auth > Users only:
-- insert into public.workshop_members(user_id) values ('CONFIRMED_UUID');
-- Import actual data privately in SQL editor, not in GitHub.
