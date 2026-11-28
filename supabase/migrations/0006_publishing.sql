-- Phase 3: social accounts, publish queue, attempts. Run in Supabase SQL Editor.

create table if not exists public.social_accounts (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  platform text not null check (platform in ('facebook','instagram','tiktok','youtube','x','linkedin','pinterest')),
  display_name text not null,
  external_id text,
  status text not null default 'not_approved'
    check (status in ('connected','limited','reconnect_required','not_approved')),
  connected_via text not null default 'manual' check (connected_via in ('manual','oauth')),
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists social_accounts_ws_idx on public.social_accounts(workspace_id, platform);

alter table public.content_variants add column if not exists account_ids uuid[] not null default '{}';

create table if not exists public.publish_jobs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  content_id uuid not null references public.content_items(id) on delete cascade,
  account_id uuid references public.social_accounts(id) on delete set null,
  platform text not null,
  status text not null default 'queued'
    check (status in ('queued','publishing','retry','published','failed','manual_required')),
  run_at timestamptz not null default now(),
  attempts int not null default 0,
  last_error text,
  external_post_id text,
  published_manually boolean not null default false,
  locked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- One job per post, platform and account: a post can never be sent twice to the same account.
create unique index if not exists publish_jobs_unique_target
  on public.publish_jobs (content_id, platform, coalesce(account_id, '00000000-0000-0000-0000-000000000000'::uuid));
create index if not exists publish_jobs_due_idx on public.publish_jobs (status, run_at);

create table if not exists public.publish_attempts (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.publish_jobs(id) on delete cascade,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  outcome text not null,
  message text,
  created_at timestamptz not null default now()
);

alter table public.social_accounts enable row level security;
alter table public.publish_jobs enable row level security;
alter table public.publish_attempts enable row level security;

create policy sa_select on public.social_accounts for select using (public.is_member(workspace_id));
create policy sa_write on public.social_accounts for all
  using (public.has_role(workspace_id, array['owner','admin']))
  with check (public.has_role(workspace_id, array['owner','admin']));

-- Jobs and attempts are written only by the server with the secret key. Members can read them.
create policy pj_select on public.publish_jobs for select using (public.is_member(workspace_id));
create policy pa_select on public.publish_attempts for select
  using (public.has_role(workspace_id, array['owner','admin','editor']));

grant select on public.publish_jobs, public.publish_attempts to authenticated;
grant select, insert, update, delete on public.social_accounts to authenticated;
grant all on public.social_accounts, public.publish_jobs, public.publish_attempts to service_role;

notify pgrst, 'reload schema';

-- Safety check. Must return zero rows.
select tablename from pg_tables where schemaname = 'public' and not rowsecurity;
