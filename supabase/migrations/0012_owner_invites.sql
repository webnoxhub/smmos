-- Allow inviting someone as workspace owner (the master does this for a client). Run in Supabase SQL Editor.
do $$
declare c record;
begin
  for c in select conname from pg_constraint where conrelid = 'public.workspace_invites'::regclass and contype = 'c' loop
    execute format('alter table public.workspace_invites drop constraint %I', c.conname);
  end loop;
end $$;
alter table public.workspace_invites
  add constraint workspace_invites_role_check check (role in ('owner','admin','editor','approver','viewer'));
notify pgrst, 'reload schema';
