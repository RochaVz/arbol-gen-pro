create table public.tree_share_links (
  id uuid primary key default gen_random_uuid(),
  tree_id uuid not null references public.trees(id),
  token_hash text not null unique,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  revoked_at timestamptz
);

alter table public.tree_share_links enable row level security;
revoke all on public.tree_share_links from public, anon, authenticated;

create unique index tree_share_links_one_active
  on public.tree_share_links(tree_id) where revoked_at is null;

create or replace function public.has_tree_read(p_tree_id uuid, p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select exists (
    select 1 from public.tree_memberships m
    join public.trees t on t.id = m.tree_id
    where m.tree_id = p_tree_id and m.user_id = p_user_id
      and m.deleted_at is null and t.deleted_at is null
  );
$$;

create or replace function public.has_tree_write(p_tree_id uuid, p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select exists (
    select 1 from public.tree_memberships m
    join public.trees t on t.id = m.tree_id
    where m.tree_id = p_tree_id and m.user_id = p_user_id
      and m.deleted_at is null and t.deleted_at is null
      and m.role in ('owner', 'admin', 'editor')
  );
$$;

revoke all on function public.has_tree_read(uuid, uuid) from public, anon;
revoke all on function public.has_tree_write(uuid, uuid) from public, anon;
grant execute on function public.has_tree_read(uuid, uuid) to authenticated, service_role;
grant execute on function public.has_tree_write(uuid, uuid) to authenticated, service_role;

create or replace function public.create_tree_share_link(p_tree_id uuid)
returns text
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_token text;
begin
  if auth.uid() is null or not exists (
    select 1 from public.trees
    where id = p_tree_id and owner_id = auth.uid() and deleted_at is null
  ) then
    raise exception 'tree_owner_required';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_tree_id::text, 0));
  update public.tree_share_links set revoked_at = now()
  where tree_id = p_tree_id and revoked_at is null;

  v_token := gen_random_uuid()::text || gen_random_uuid()::text;
  insert into public.tree_share_links(tree_id, token_hash, created_by)
  values (p_tree_id, encode(sha256(convert_to(v_token, 'UTF8')), 'hex'), auth.uid());
  return v_token;
end;
$$;

create or replace function public.revoke_tree_share_link(p_tree_id uuid)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
begin
  if auth.uid() is null or not exists (
    select 1 from public.trees
    where id = p_tree_id and owner_id = auth.uid() and deleted_at is null
  ) then
    raise exception 'tree_owner_required';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_tree_id::text, 0));
  update public.tree_share_links set revoked_at = now()
  where tree_id = p_tree_id and revoked_at is null;
end;
$$;

create or replace function public.accept_tree_share_link(p_token text)
returns uuid
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_tree_id uuid;
  v_role text;
  v_deleted_at bigint;
  v_now bigint := (extract(epoch from clock_timestamp()) * 1000)::bigint;
begin
  if auth.uid() is null then
    raise exception 'authentication_required';
  end if;
  if p_token is null or length(p_token) <> 72 then
    raise exception 'invalid_or_revoked_invitation';
  end if;

  select l.tree_id into v_tree_id
  from public.tree_share_links l
  join public.trees t on t.id = l.tree_id
  where l.token_hash = encode(sha256(convert_to(p_token, 'UTF8')), 'hex')
    and l.revoked_at is null and t.deleted_at is null
  for update of l;

  if v_tree_id is null then
    raise exception 'invalid_or_revoked_invitation';
  end if;

  insert into public.tree_memberships(tree_id, user_id, role, invited_by, accepted_at, joined_at, created_at, updated_at, server_version)
  select v_tree_id, auth.uid(), 'editor', created_by, v_now, v_now, v_now, v_now, 1
  from public.tree_share_links
  where tree_id = v_tree_id and revoked_at is null
  on conflict (tree_id, user_id) do nothing;

  select role, deleted_at into v_role, v_deleted_at
  from public.tree_memberships
  where tree_id = v_tree_id and user_id = auth.uid();
  if v_role is null or v_deleted_at is not null or v_role not in ('owner', 'admin', 'editor') then
    raise exception 'membership_inactive_or_read_only';
  end if;

  return v_tree_id;
end;
$$;

revoke all on function public.create_tree_share_link(uuid) from public, anon;
revoke all on function public.revoke_tree_share_link(uuid) from public, anon;
revoke all on function public.accept_tree_share_link(text) from public, anon;
grant execute on function public.create_tree_share_link(uuid) to authenticated;
grant execute on function public.revoke_tree_share_link(uuid) to authenticated;
grant execute on function public.accept_tree_share_link(text) to authenticated;

drop policy if exists "tm_insert" on public.tree_memberships;
drop policy if exists "tm_update" on public.tree_memberships;
drop policy if exists "ti_insert" on public.tree_invitations;
drop policy if exists "ti_update" on public.tree_invitations;
drop policy if exists "trees_update" on public.trees;

create policy "trees_update_owner" on public.trees for update
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());
