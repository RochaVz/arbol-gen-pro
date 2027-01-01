create or replace function public.shared_photo_tree_ids()
returns table(tree_id uuid)
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select t.id
  from public.trees t
  join public.tree_memberships m on m.tree_id = t.id
  where m.user_id = auth.uid()
    and m.deleted_at is null
    and m.role in ('owner', 'admin', 'editor')
    and t.deleted_at is null
    and (
      exists (select 1 from public.tree_share_links l where l.tree_id = t.id and l.revoked_at is null)
      or exists (
        select 1 from public.tree_memberships other
        where other.tree_id = t.id and other.user_id <> t.owner_id
          and other.deleted_at is null
      )
    );
$$;

revoke all on function public.shared_photo_tree_ids() from public, anon;
grant execute on function public.shared_photo_tree_ids() to authenticated;
