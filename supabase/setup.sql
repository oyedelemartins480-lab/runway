-- Runway accounts and sync. Run once in Supabase: SQL Editor -> New query -> paste -> Run.
-- One row per saved item. Each person can reach only their own rows.

create table if not exists public.runway_items (
  user_id    uuid    not null default auth.uid() references auth.users (id) on delete cascade,
  kind       text    not null check (kind in ('opp', 'track', 'profile')),
  id         text    not null check (length(id) between 1 and 200),
  data       jsonb   not null default '{}'::jsonb check (octet_length(data::text) < 200000),
  deleted    boolean not null default false,
  changed_at bigint  not null,
  primary key (user_id, kind, id)
);

alter table public.runway_items enable row level security;

drop policy if exists "Own rows only" on public.runway_items;
create policy "Own rows only" on public.runway_items
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

revoke all on public.runway_items from anon;
grant select, insert, update, delete on public.runway_items to authenticated;

-- A device that was offline must not overwrite a newer change from another device.
create or replace function public.runway_keep_newest() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.changed_at <= old.changed_at then
    return null;
  end if;
  return new;
end $$;

drop trigger if exists runway_keep_newest on public.runway_items;
create trigger runway_keep_newest before update on public.runway_items
  for each row execute function public.runway_keep_newest();
