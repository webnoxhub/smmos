-- SMM OS Phase 1 foundation. Already applied to the smm-os Supabase project.
create extension if not exists "pgcrypto";

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique not null,
  full_name text,
  is_master boolean not null default false,
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name', ''))
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create table if not exists public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text unique not null,
  timezone text not null default 'UTC',
  enabled_platforms text[] not null default '{}',
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create table if not exists public.workspace_members (
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null check (role in ('owner','admin','editor','approver','viewer')),
  created_at timestamptz not null default now(),
  primary key (workspace_id, user_id)
);

create table if not exists public.workspace_invites (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  email text not null,
  role text not null check (role in ('admin','editor','approver','viewer')),
  token text unique not null default encode(gen_random_bytes(24),'hex'),
  invited_by uuid references public.profiles(id),
  expires_at timestamptz not null default now() + interval '7 days',
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid references public.workspaces(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete set null,
  email text,
  action text not null,
  details jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index if not exists audit_logs_ws_idx on public.audit_logs(workspace_id, created_at desc);

create table if not exists public.login_security (
  email text primary key,
  failed_count int not null default 0,
  state text not null default 'ok' check (state in ('ok','frozen','locked')),
  retries_used int not null default 0,
  next_retry_at timestamptz,
  updated_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  body text,
  severity text not null default 'info' check (severity in ('info','warning','critical')),
  read_at timestamptz,
  created_at timestamptz not null default now()
);

-- helpers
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

-- RLS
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
  using (id = auth.uid()) with check (id = auth.uid() and is_master = (select is_master from public.profiles where id = auth.uid()));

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

-- login_security: server (service role) only. No policies = no client access.
create policy ls_master_read on public.login_security for select using (public.is_master());

create policy notif_own on public.notifications for select using (user_id = auth.uid());
create policy notif_update_own on public.notifications for update using (user_id = auth.uid());
