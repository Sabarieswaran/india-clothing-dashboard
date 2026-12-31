-- Each line must print "ok". Run after the migration and the starting data.
\set QUIET on
\pset tuples_only on
create or replace function pg_temp.try(who text, uid text, q text, want text) returns text language plpgsql as $$
declare n int; res text;
begin
  perform set_config('request.jwt.claim.sub', uid, true); execute 'set local role ' || who;
  begin execute q; get diagnostics n = row_count; res := 'rows ' || n; exception when others then res := sqlerrm; end;
  reset role; perform set_config('request.jwt.claim.sub', '', true);
  return case when res ~ want then 'ok    ' else 'FAIL  ' end || who || case when uid like '%a1' then ' (admin)' when uid like '%c3' then ' (viewer)' when uid <> '' then ' (stranger)' else '' end || ': ' || left(q, 90) || '  ->  ' || left(res, 90);
end $$;
\set A '\'00000000-0000-0000-0000-0000000000a1\''
\set V '\'00000000-0000-0000-0000-0000000000c3\''
\set B '\'00000000-0000-0000-0000-0000000000b2\''
begin;
select pg_temp.try('anon','','select id, data from public.datasets','permission denied');
select pg_temp.try('anon','','select title from public.datasets','permission denied');
select pg_temp.try('anon','','select public.awake()','rows 1');
select pg_temp.try('anon','','select * from public.viewers','permission denied');
select pg_temp.try('anon','','select updated_by from public.datasets','permission denied');
select pg_temp.try('anon','','update public.datasets set title = ''x''','permission denied');
select pg_temp.try('anon','','insert into public.datasets (id) values (''x'')','permission denied');
select pg_temp.try('anon','','delete from public.datasets','permission denied');
select pg_temp.try('anon','','select * from public.dataset_versions','permission denied');
select pg_temp.try('anon','','select * from public.admins','permission denied');
select pg_temp.try('authenticated',:B,'select id from public.datasets','rows 0');
select pg_temp.try('authenticated',:B,'update public.datasets set title = ''x''','rows 0');
select pg_temp.try('authenticated',:B,'delete from public.datasets','rows 0');
select pg_temp.try('authenticated',:B,'insert into public.datasets (id,section,title,basis,fields,data) values (''x1'',''s'',''t'',''own'',''[]'',''[]'')','row-level security');
select pg_temp.try('authenticated',:B,'insert into public.admins (user_id) values (''00000000-0000-0000-0000-0000000000b2'')','permission denied');
select pg_temp.try('authenticated',:B,'select * from public.dataset_versions','rows 0');
select pg_temp.try('authenticated',:B,'select * from public.admins','rows 0');
select pg_temp.try('authenticated',:B,'insert into public.viewers (user_id) values (''00000000-0000-0000-0000-0000000000b2'')','permission denied');
select pg_temp.try('authenticated',:V,'select id from public.datasets where is_public','rows [1-9]');
select pg_temp.try('authenticated',:V,'select id from public.datasets where not is_public','rows 0');
select pg_temp.try('authenticated',:V,'update public.datasets set title = ''x''','rows 0');
select pg_temp.try('authenticated',:V,'delete from public.datasets','rows 0');
select pg_temp.try('authenticated',:V,'insert into public.datasets (id,section,title,basis,fields,data) values (''x1'',''s'',''t'',''own'',''[]'',''[]'')','row-level security');
select pg_temp.try('authenticated',:V,'select * from public.dataset_versions','rows 0');
select pg_temp.try('authenticated',:V,'insert into public.admins (user_id) values (''00000000-0000-0000-0000-0000000000c3'')','permission denied');
select pg_temp.try('authenticated',:A,'insert into public.admins (user_id) values (''00000000-0000-0000-0000-0000000000b2'')','permission denied');
select pg_temp.try('authenticated',:A,'select id from public.datasets','rows [1-9]');
select pg_temp.try('authenticated',:A,'update public.datasets set data = jsonb_set(data, ''{0,online}'', ''7'') where id = ''s_online''','rows 1');
select pg_temp.try('authenticated',:A,'select * from public.dataset_versions where dataset_id = ''s_online'' and data #>> ''{0,online}'' <> ''7''','rows 1');
select pg_temp.try('authenticated',:A,'select 1 from public.datasets where id = ''s_online'' and version = 2 and updated_by is not null','rows 1');
select pg_temp.try('authenticated',:A,'delete from public.dataset_versions','permission denied');
select pg_temp.try('authenticated',:A,'update public.datasets set data = jsonb_set(data, ''{0,online}'', ''"many"'') where id = ''s_online''','must be a number');
select pg_temp.try('authenticated',:A,'update public.datasets set data = jsonb_set(data, ''{0,online}'', ''-5'') where id = ''s_online''','outside the allowed');
select pg_temp.try('authenticated',:A,'update public.datasets set data = jsonb_set(data, ''{0,value}'', ''0'') where id = ''assumptions''','outside the allowed');
select pg_temp.try('authenticated',:A,'update public.datasets set data = data - 0 where id = ''m_fees''','The page needs "Flipkart"');
select pg_temp.try('authenticated',:A,'update public.datasets set data = jsonb_set(data, ''{0,seg}'', ''"dogs"'') where id = ''s_cats''','not one of the choices');
select pg_temp.try('authenticated',:A,'update public.datasets set data = jsonb_set(data, ''{0,url}'', ''"javascript:alert(1)"'') where id = ''sources''','must start with http');
select pg_temp.try('authenticated',:A,'update public.datasets set data = data || (data -> 0) where id = ''sources''','there twice');
rollback;
