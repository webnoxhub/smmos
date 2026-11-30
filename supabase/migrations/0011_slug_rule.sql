-- Allow workspace addresses of 2 to 30 characters: small letters, numbers and hyphens.
alter table public.workspaces drop constraint if exists workspaces_slug_check;
alter table public.workspaces add constraint workspaces_slug_check
  check (slug ~ '^[a-z0-9][a-z0-9-]{0,28}[a-z0-9]$');
