create or replace function public.has_tree_write(p_tree_id uuid, p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.tree_memberships m
    where m.tree_id = p_tree_id
      and m.user_id = p_user_id
      and m.deleted_at is null
      and m.role in ('owner', 'admin', 'editor')
  );
$$;

create or replace function public.has_tree_read(p_tree_id uuid, p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.tree_memberships m
    where m.tree_id = p_tree_id
      and m.user_id = p_user_id
      and m.deleted_at is null
  );
$$;

revoke all on function public.has_tree_write(uuid, uuid) from public;
revoke all on function public.has_tree_read(uuid, uuid) from public;
grant execute on function public.has_tree_write(uuid, uuid) to authenticated, service_role;
grant execute on function public.has_tree_read(uuid, uuid) to authenticated, service_role;
