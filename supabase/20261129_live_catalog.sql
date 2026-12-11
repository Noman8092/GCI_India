-- GCI India: make the public course catalog safely readable and live.
-- Run once in Supabase Dashboard -> SQL Editor as the project owner.
-- This file does NOT expose unpublished courses and does NOT grant write access.

begin;

alter table public.courses enable row level security;

do $$
begin
  if not exists (
    select 1
    from pg_policies
    where schemaname = 'public'
      and tablename = 'courses'
      and policyname = 'public_read_published_courses'
  ) then
    create policy public_read_published_courses
      on public.courses
      for select
      to anon, authenticated
      using (published = true);
  end if;
end
$$;

-- Allow browser clients to receive INSERT/UPDATE/DELETE notifications for the
-- catalog. Realtime still applies the row-level-security policy above.
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'courses'
  ) then
    execute 'alter publication supabase_realtime add table public.courses';
  end if;
end
$$;

commit;

-- Optional verification after the deployment:
-- select id, slug, title, published, sort_order
-- from public.courses
-- order by sort_order, id;
