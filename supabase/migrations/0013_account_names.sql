-- Username and account name for connected accounts. Run in Supabase SQL Editor.
alter table public.social_accounts add column if not exists username text;
alter table public.social_accounts add column if not exists account_name text;
notify pgrst, 'reload schema';
