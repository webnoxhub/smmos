-- Content campaigns. Run in Supabase SQL Editor.
create table if not exists public.campaigns (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists campaigns_ws_idx on public.campaigns(workspace_id, created_at desc);

alter table public.content_items add column if not exists campaign_id uuid references public.campaigns(id) on delete set null;

alter table public.campaigns enable row level security;
create policy campaigns_select on public.campaigns for select using (public.is_member(workspace_id));
create policy campaigns_write on public.campaigns for all
  using (public.has_role(workspace_id, array['owner','admin','editor']))
  with check (public.has_role(workspace_id, array['owner','admin','editor']));

grant select, insert, update, delete on public.campaigns to authenticated;
grant all on public.campaigns to service_role;
notify pgrst, 'reload schema';

-- Safety check. Must return zero rows.
select tablename from pg_tables where schemaname = 'public' and not rowsecurity;
