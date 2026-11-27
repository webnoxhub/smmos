-- Aligns an existing database with what the app expects. Safe to run more than once.

-- 1) Access for logged in users. RLS policies still decide which rows they can see.
grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to authenticated, service_role;
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public grant all on tables to service_role;
-- The login lockout table is only for the server (secret key). Browsers get nothing.
revoke all on public.login_security from anon, authenticated;

-- 2) Columns the app uses, in case an older version of a table is missing them.
alter table public.profiles add column if not exists is_master boolean not null default false;
alter table public.profiles add column if not exists full_name text;
alter table public.workspaces add column if not exists timezone text not null default 'UTC';
alter table public.workspaces add column if not exists enabled_platforms text[] not null default '{}';
alter table public.workspaces add column if not exists created_by uuid;
alter table public.audit_logs add column if not exists email text;
alter table public.audit_logs add column if not exists details jsonb not null default '{}';
alter table public.notifications add column if not exists severity text not null default 'info';
alter table public.notifications add column if not exists read_at timestamptz;

-- 3) The function the Create workspace button calls.
create or replace function public.create_workspace(p_name text, p_slug text, p_platforms text[])
returns uuid language plpgsql security definer set search_path = public as $$
declare ws uuid;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  insert into public.workspaces (name, slug, enabled_platforms, created_by)
  values (p_name, p_slug, coalesce(p_platforms,'{}'), auth.uid()) returning id into ws;
  insert into public.workspace_members (workspace_id, user_id, role) values (ws, auth.uid(), 'owner');
  insert into public.audit_logs (workspace_id, user_id, action, details)
  values (ws, auth.uid(), 'workspace.created', jsonb_build_object('name', p_name));
  return ws;
end $$;
revoke all on function public.create_workspace(text, text, text[]) from public, anon;
grant execute on function public.create_workspace(text, text, text[]) to authenticated;

-- Make Supabase pick up the new function right away.
notify pgrst, 'reload schema';

-- 4) Safety check. Must return zero rows. Anything listed has RLS OFF.
select tablename from pg_tables where schemaname = 'public' and not rowsecurity;
