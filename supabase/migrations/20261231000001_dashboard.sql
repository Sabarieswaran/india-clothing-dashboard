-- Dashboard data, one row per table of figures. Visitors read public rows. Only admins write.
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to anon, authenticated;

create table public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  added_at timestamptz not null default now()
);

create table public.datasets (
  id text primary key check (id ~ '^[a-z][a-z0-9_]{0,40}$'),
  section text not null,
  title text not null check (length(title) between 1 and 120),
  description text not null default '' check (length(description) <= 600),
  basis text not null check (basis in ('disclosed', 'industry', 'derived', 'assumption', 'projection', 'own', 'mixed')),
  fields jsonb not null check (jsonb_typeof(fields) = 'array'),
  key_field text,
  keep text[] not null default '{}',
  data jsonb not null check (jsonb_typeof(data) = 'array'),
  is_public boolean not null default false,
  pos int not null default 0,
  version int not null default 1,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);

create table public.dataset_versions (
  id bigint generated always as identity primary key,
  dataset_id text not null,
  version int not null,
  title text not null,
  data jsonb not null,
  saved_at timestamptz not null,
  replaced_at timestamptz not null default now(),
  replaced_by uuid references auth.users (id) on delete set null,
  unique (dataset_id, version)
);
create index datasets_updated_by on public.datasets (updated_by);
create index dataset_versions_by on public.dataset_versions (replaced_by);

create function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.admins a where a.user_id = (select auth.uid())) $$;
revoke all on function private.is_admin() from public;
grant execute on function private.is_admin() to anon, authenticated;

-- Checks every row against the table's own field list, so a bad number can never reach the page.
create function private.check_rows(fields jsonb, rows jsonb, key_field text, keep text[]) returns void
language plpgsql immutable set search_path = '' as $$
declare r jsonb; f jsonb; v jsonb; n int := 0; k text; seen text[] := '{}'; t text; c jsonb; ok boolean;
begin
  if jsonb_array_length(rows) > 3000 then raise exception 'Too many rows. The limit is 3,000.' using errcode = 'check_violation'; end if;
  if pg_catalog.octet_length(rows::text) > 900000 then raise exception 'This table is too big. The limit is 900 KB.' using errcode = 'check_violation'; end if;
  for r in select * from pg_catalog.jsonb_array_elements(rows) loop
    n := n + 1;
    if jsonb_typeof(r) <> 'object' then raise exception 'Row %: not a valid row.', n using errcode = 'check_violation'; end if;
    for f in select * from pg_catalog.jsonb_array_elements(fields) loop
      v := r -> (f ->> 'key'); t := coalesce(jsonb_typeof(v), 'null');
      if t = 'null' or (t = 'string' and pg_catalog.btrim(v #>> '{}') = '') then
        if coalesce((f ->> 'required')::boolean, false) then raise exception 'Row %: "%" is empty.', n, f ->> 'label' using errcode = 'check_violation'; end if;
        continue;
      end if;
      if (f ->> 'type') = 'number' and t <> 'number' then raise exception 'Row %: "%" must be a number.', n, f ->> 'label' using errcode = 'check_violation'; end if;
      if (f ->> 'type') = 'text' and t <> 'string' then raise exception 'Row %: "%" must be words.', n, f ->> 'label' using errcode = 'check_violation'; end if;
      if (f ->> 'type') = 'list' and t <> 'array' and key_field is not null then raise exception 'Row %: "%" must be a list.', n, f ->> 'label' using errcode = 'check_violation'; end if;
      if t = 'number' and ((f ? 'min' and (v #>> '{}')::numeric < (f ->> 'min')::numeric) or (f ? 'max' and (v #>> '{}')::numeric > (f ->> 'max')::numeric)
        or (f ->> 'key' = 'value' and ((r ? 'min' and (v #>> '{}')::numeric < (r ->> 'min')::numeric) or (r ? 'max' and (v #>> '{}')::numeric > (r ->> 'max')::numeric)))) then
        raise exception 'Row %: "%" is outside the allowed range.', n, f ->> 'label' using errcode = 'check_violation'; end if;
      if f ? 'choices' then
        ok := false;
        for c in select * from pg_catalog.jsonb_array_elements(f -> 'choices') loop if v = coalesce(c -> 'value', c) then ok := true; end if; end loop;
        if not ok then raise exception 'Row %: "%" is not one of the choices.', n, f ->> 'label' using errcode = 'check_violation'; end if;
      end if;
      if coalesce((f ->> 'url')::boolean, false) and (v #>> '{}') !~ '^https?://[^[:space:]]+$' then raise exception 'Row %: "%" must start with http:// or https://.', n, f ->> 'label' using errcode = 'check_violation'; end if;
    end loop;
    if key_field is not null then
      k := r ->> key_field;
      if k is null then raise exception 'Row %: the name is empty.', n using errcode = 'check_violation'; end if;
      if k = any (seen) then raise exception 'Row %: "%" is there twice.', n, k using errcode = 'check_violation'; end if;
      seen := seen || k;
    end if;
  end loop;
  foreach k in array keep loop
    if not (k = any (seen)) then raise exception 'The page needs "%". It cannot be removed or renamed.', k using errcode = 'check_violation'; end if;
  end loop;
end $$;

create function private.before_dataset() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform private.check_rows(new.fields, new.data, new.key_field, new.keep);
  if tg_op = 'UPDATE' then
    if new.id <> old.id then raise exception 'The id cannot change.' using errcode = 'check_violation'; end if;
    new.version := old.version + 1;
  end if;
  new.updated_at := now();
  new.updated_by := (select auth.uid());
  return new;
end $$;
create trigger before_dataset before insert or update on public.datasets for each row execute function private.before_dataset();

-- Every earlier copy is kept, so any change can be undone. The newest 50 stay.
create function private.keep_version() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.dataset_versions (dataset_id, version, title, data, saved_at, replaced_by)
    values (old.id, old.version, old.title, old.data, old.updated_at, (select auth.uid())) on conflict (dataset_id, version) do nothing;
  delete from public.dataset_versions v where v.dataset_id = old.id and v.id not in
    (select x.id from public.dataset_versions x where x.dataset_id = old.id order by x.id desc limit 50);
  return null;
end $$;
create trigger keep_version after update or delete on public.datasets for each row execute function private.keep_version();
revoke all on function private.before_dataset(), private.keep_version(), private.check_rows(jsonb, jsonb, text, text[]) from public;

alter table public.admins enable row level security;
alter table public.datasets enable row level security;
alter table public.dataset_versions enable row level security;

revoke all on public.admins, public.datasets, public.dataset_versions from anon, authenticated;
grant select (id, section, title, description, basis, fields, key_field, keep, data, is_public, pos, version, updated_at) on public.datasets to anon;
grant select, insert, update, delete on public.datasets to authenticated;
grant select on public.dataset_versions to authenticated;
grant select on public.admins to authenticated;

create policy "Visitors read public tables" on public.datasets for select to anon using (is_public);
create policy "Signed-in people read public tables, admins read all" on public.datasets for select to authenticated using (is_public or (select private.is_admin()));
create policy "Admins add" on public.datasets for insert to authenticated with check ((select private.is_admin()));
create policy "Admins edit" on public.datasets for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Admins delete" on public.datasets for delete to authenticated using ((select private.is_admin()));
create policy "Admins read earlier copies" on public.dataset_versions for select to authenticated using ((select private.is_admin()));
create policy "You can see your own admin row" on public.admins for select to authenticated using (user_id = (select auth.uid()));

-- Tells open pages that a table changed. It carries only the name and version, never the figures.
create function private.tell_pages() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.is_public then
    begin
      perform realtime.send(jsonb_build_object('id', new.id, 'version', new.version), 'changed', 'dashboard', false);
    exception when others then null; -- a failed signal must never block a save; pages also check by themselves
    end;
  end if;
  return null;
end $$;
revoke all on function private.tell_pages() from public;
create trigger tell_pages after insert or update on public.datasets for each row execute function private.tell_pages();
