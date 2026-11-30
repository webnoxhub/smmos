-- Run in Supabase SQL Editor.

-- 1) The master has full rights in every workspace.
create or replace function public.has_role(wid uuid, roles text[]) returns boolean
language sql stable security definer set search_path to '' as $$
  select exists (
    select 1 from public.workspace_members
    where workspace_id = wid and user_id = (select auth.uid()) and role = any (roles)
  ) or exists (
    select 1 from public.profiles where id = (select auth.uid()) and is_master
  );
$$;

-- 2) Only the master can create workspaces.
create or replace function public.create_workspace(p_name text, p_slug text, p_platforms text[])
returns uuid language plpgsql security definer set search_path = public as $$
declare ws uuid;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  if not public.is_master() then raise exception 'Only the master can create workspaces'; end if;
  insert into public.workspaces (name, slug, enabled_platforms, created_by)
  values (p_name, p_slug, coalesce(p_platforms,'{}'), auth.uid()) returning id into ws;
  insert into public.workspace_members (workspace_id, user_id, role) values (ws, auth.uid(), 'owner');
  insert into public.audit_logs (workspace_id, user_id, action, details)
  values (ws, auth.uid(), 'workspace.created', jsonb_build_object('name', p_name, 'slug', p_slug));
  return ws;
end $$;
revoke all on function public.create_workspace(text, text, text[]) from public, anon;
grant execute on function public.create_workspace(text, text, text[]) to authenticated;

-- 3) People who ask to join from the public home page. Written by the server only.
create table if not exists public.join_requests (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  business text,
  message text,
  status text not null default 'new' check (status in ('new','contacted','closed')),
  created_at timestamptz not null default now()
);
create index if not exists join_requests_created_idx on public.join_requests(created_at desc);
alter table public.join_requests enable row level security;
create policy jr_master_read on public.join_requests for select using (public.is_master());
create policy jr_master_update on public.join_requests for update using (public.is_master());
revoke all on public.join_requests from anon;
grant select, update on public.join_requests to authenticated;
grant all on public.join_requests to service_role;

notify pgrst, 'reload schema';

-- Safety check. Must return zero rows.
select tablename from pg_tables where schemaname = 'public' and not rowsecurity;
