-- Encrypted login tokens for connected social accounts. Server only (secret key). Run in Supabase SQL Editor.
create table if not exists public.oauth_credentials (
  account_id uuid primary key references public.social_accounts(id) on delete cascade,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  access_token_enc text not null,
  refresh_token_enc text,
  expires_at timestamptz,
  scopes text[] not null default '{}',
  updated_at timestamptz not null default now()
);

alter table public.oauth_credentials enable row level security;
-- No policies on purpose. Browsers and logged in users can never read this table.
revoke all on public.oauth_credentials from anon, authenticated;
grant all on public.oauth_credentials to service_role;

notify pgrst, 'reload schema';

-- Safety check. Must return zero rows.
select tablename from pg_tables where schemaname = 'public' and not rowsecurity;
