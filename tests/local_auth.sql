create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
create schema auth; create table auth.users (id uuid primary key, email text);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema auth, public to anon, authenticated; grant execute on function auth.uid() to anon, authenticated;
alter default privileges in schema public grant all on tables to anon, authenticated;
create schema realtime; create table realtime.sent (payload jsonb, event text, topic text, private boolean);
create function realtime.send(payload jsonb, event text, topic text, private boolean default true) returns void language sql as $$ insert into realtime.sent values ($1,$2,$3,$4) $$;
insert into auth.users values ('00000000-0000-0000-0000-0000000000a1','admin@example.test'),('00000000-0000-0000-0000-0000000000b2','stranger@example.test'),('00000000-0000-0000-0000-0000000000c3','viewer@example.test');
