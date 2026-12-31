-- Nobody sees any figure without a login. Two lists decide: admins edit, viewers only look.
create table public.viewers (
  user_id uuid primary key references auth.users (id) on delete cascade,
  added_at timestamptz not null default now()
);
alter table public.viewers enable row level security;
revoke all on public.viewers from anon, authenticated;

create function private.can_view() returns boolean
language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.viewers v where v.user_id = (select auth.uid())) or (select private.is_admin()) $$;
revoke all on function private.can_view() from public;
grant execute on function private.can_view() to authenticated;

drop policy "Visitors read public tables" on public.datasets;
drop policy "Signed-in people read public tables, admins read all" on public.datasets;
revoke select on public.datasets from anon;
revoke select (id, section, title, description, basis, fields, key_field, keep, data, is_public, pos, version, updated_at) on public.datasets from anon;
create policy "Viewers read shared tables, admins read all" on public.datasets for select to authenticated
  using ((is_public and (select private.can_view())) or (select private.is_admin()));
comment on column public.datasets.is_public is 'true: every viewer login can see this table. false: only admins.';

-- The signal to open pages now says only that something changed.
create or replace function private.tell_pages() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  begin
    perform realtime.send('{}'::jsonb, 'changed', 'dashboard', false);
  exception when others then null;
  end;
  return null;
end $$;

-- Lets the twice-weekly visit keep a free database awake. It returns nothing useful.
create function public.awake() returns text language sql stable set search_path = '' as $$ select 'yes' $$;
revoke all on function public.awake() from public;
grant execute on function public.awake() to anon, authenticated;
