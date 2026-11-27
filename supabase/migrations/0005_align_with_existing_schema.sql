-- Run this BEFORE 0002 and 0003. Safe to run more than once.
-- Fits the app to the tables that already exist. Does not delete any data.

-- Helper functions used by every policy.
create or replace function public.is_master() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select is_master from public.profiles where id = auth.uid()), false)
$$;
create or replace function public.is_member(ws uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.workspace_members where workspace_id = ws and user_id = auth.uid())
$$;
create or replace function public.has_role(ws uuid, roles text[]) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.workspace_members
    where workspace_id = ws and user_id = auth.uid() and role = any(roles))
$$;

-- audit_logs: the app writes user_id, email and details.
alter table public.audit_logs add column if not exists user_id uuid references public.profiles(id) on delete set null;
alter table public.audit_logs add column if not exists email text;
alter table public.audit_logs add column if not exists details jsonb not null default '{}';

-- login_security: state values are active, frozen, locked.
do $$
declare c record;
begin
  for c in select conname from pg_constraint where conrelid = 'public.login_security'::regclass and contype = 'c' loop
    execute format('alter table public.login_security drop constraint %I', c.conname);
  end loop;
end $$;
alter table public.login_security
  add constraint login_security_state_check check (state in ('active','frozen','locked'));

-- Reset policies on these tables to one known set, so nothing old stays open.
do $$
declare p record;
begin
  for p in select schemaname, tablename, policyname from pg_policies
    where schemaname = 'public'
      and tablename in ('profiles','workspaces','workspace_members','workspace_invites','audit_logs','login_security','notifications')
  loop
    execute format('drop policy %I on %I.%I', p.policyname, p.schemaname, p.tablename);
  end loop;
end $$;

alter table public.profiles enable row level security;
alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.workspace_invites enable row level security;
alter table public.audit_logs enable row level security;
alter table public.login_security enable row level security;
alter table public.notifications enable row level security;

create policy profiles_self on public.profiles for select
  using (id = auth.uid() or public.is_master()
    or exists (select 1 from public.workspace_members a join public.workspace_members b
      on a.workspace_id = b.workspace_id where a.user_id = auth.uid() and b.user_id = profiles.id));
create policy profiles_update_self on public.profiles for update
  using (id = auth.uid()) with check (id = auth.uid() and is_master = public.is_master());

create policy ws_select on public.workspaces for select using (public.is_member(id) or public.is_master());
create policy ws_update on public.workspaces for update using (public.has_role(id, array['owner','admin']));

create policy wm_select on public.workspace_members for select using (public.is_member(workspace_id) or public.is_master());
create policy wm_manage on public.workspace_members for all
  using (public.has_role(workspace_id, array['owner','admin']))
  with check (public.has_role(workspace_id, array['owner','admin']));

create policy inv_manage on public.workspace_invites for all
  using (public.has_role(workspace_id, array['owner','admin']))
  with check (public.has_role(workspace_id, array['owner','admin']));

create policy audit_select on public.audit_logs for select
  using (public.has_role(workspace_id, array['owner','admin']) or public.is_master());

create policy ls_master_read on public.login_security for select using (public.is_master());

create policy notif_own on public.notifications for select using (user_id = auth.uid());
create policy notif_update_own on public.notifications for update using (user_id = auth.uid());

notify pgrst, 'reload schema';

-- Safety check. Must return zero rows. Anything listed has RLS OFF.
select tablename from pg_tables where schemaname = 'public' and not rowsecurity;
