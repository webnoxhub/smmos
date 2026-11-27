-- Phase 2 actions write audit rows with the logged in user's session, so members need an insert policy.
-- The user can only write rows for their own workspace and only as themselves.
drop policy if exists audit_insert_member on public.audit_logs;
create policy audit_insert_member on public.audit_logs for insert
  with check (workspace_id is not null and public.is_member(workspace_id) and user_id = auth.uid());

-- Safety check: this must return zero rows. Any table listed here has RLS OFF.
-- select schemaname, tablename from pg_tables where schemaname = 'public' and not rowsecurity;
