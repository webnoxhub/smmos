-- Run 0005 first. Phase 2: media, content, per platform variants, invite accept. Run in Supabase SQL Editor.

create table if not exists public.media_assets (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  path text not null,
  name text not null,
  mime text not null,
  size bigint not null default 0,
  uploaded_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists media_ws_idx on public.media_assets(workspace_id, created_at desc);

create table if not exists public.content_items (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  title text not null,
  status text not null default 'draft'
    check (status in ('draft','pending_review','ready','scheduled','publishing','published','failed','manual_required')),
  needs_approval boolean not null default false,
  scheduled_at timestamptz,
  review_note text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists content_ws_idx on public.content_items(workspace_id, scheduled_at);

create table if not exists public.content_variants (
  id uuid primary key default gen_random_uuid(),
  content_id uuid not null references public.content_items(id) on delete cascade,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  platform text not null check (platform in ('facebook','instagram','tiktok','youtube','x','linkedin','pinterest')),
  caption text not null default '',
  hashtags text not null default '',
  media_ids uuid[] not null default '{}',
  unique (content_id, platform)
);

alter table public.media_assets enable row level security;
alter table public.content_items enable row level security;
alter table public.content_variants enable row level security;

create policy media_select on public.media_assets for select using (public.is_member(workspace_id));
create policy media_insert on public.media_assets for insert
  with check (public.has_role(workspace_id, array['owner','admin','editor']));
create policy media_delete on public.media_assets for delete
  using (public.has_role(workspace_id, array['owner','admin','editor']));

create policy content_select on public.content_items for select using (public.is_member(workspace_id));
create policy content_insert on public.content_items for insert
  with check (public.has_role(workspace_id, array['owner','admin','editor']));
create policy content_update on public.content_items for update
  using (public.has_role(workspace_id, array['owner','admin','editor','approver']));
create policy content_delete on public.content_items for delete
  using (public.has_role(workspace_id, array['owner','admin','editor']));

create policy variant_select on public.content_variants for select using (public.is_member(workspace_id));
create policy variant_write on public.content_variants for all
  using (public.has_role(workspace_id, array['owner','admin','editor']))
  with check (public.has_role(workspace_id, array['owner','admin','editor']));

-- Storage bucket for media. Files live under <workspace_id>/<file>.
insert into storage.buckets (id, name, public) values ('media', 'media', false) on conflict (id) do nothing;

create policy media_obj_select on storage.objects for select
  using (bucket_id = 'media' and public.is_member(((storage.foldername(name))[1])::uuid));
create policy media_obj_insert on storage.objects for insert
  with check (bucket_id = 'media' and public.has_role(((storage.foldername(name))[1])::uuid, array['owner','admin','editor']));
create policy media_obj_delete on storage.objects for delete
  using (bucket_id = 'media' and public.has_role(((storage.foldername(name))[1])::uuid, array['owner','admin','editor']));

-- Accept an invite. The logged in email must match the invited email.
create or replace function public.accept_invite(p_token text) returns text
language plpgsql security definer set search_path = public as $$
declare inv public.workspace_invites; me text; slug text;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  select email into me from public.profiles where id = auth.uid();
  select * into inv from public.workspace_invites where token_hash = encode(sha256(convert_to(p_token, 'UTF8')), 'hex');
  if inv.id is null then raise exception 'Invite not found'; end if;
  if inv.accepted_at is not null then raise exception 'Invite already used'; end if;
  if inv.expires_at < now() then raise exception 'Invite expired'; end if;
  if lower(inv.email) <> lower(me) then raise exception 'This invite is for another email'; end if;
  insert into public.workspace_members (workspace_id, user_id, role)
  values (inv.workspace_id, auth.uid(), inv.role) on conflict (workspace_id, user_id) do nothing;
  update public.workspace_invites set accepted_at = now() where id = inv.id;
  insert into public.audit_logs (workspace_id, user_id, action, details)
  values (inv.workspace_id, auth.uid(), 'team.invite_accepted', jsonb_build_object('role', inv.role));
  select w.slug into slug from public.workspaces w where w.id = inv.workspace_id;
  return slug;
end $$;
