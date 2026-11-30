-- The master can read every workspace (read only). Writing still needs a real role,
-- so the master has to join a workspace as owner first, which is logged in the audit log.
create or replace function public.is_member(wid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.workspace_members
    where workspace_id = wid and user_id = (select auth.uid())
  ) or exists (
    select 1 from public.profiles where id = (select auth.uid()) and is_master
  );
$$;

notify pgrst, 'reload schema';
