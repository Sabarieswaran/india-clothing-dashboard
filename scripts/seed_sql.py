"""Turns a starting-data file into SQL. Usage: seed_sql.py file.json > seed.sql"""
import json,sys
q=lambda s: 'null' if s is None else "'"+str(s).replace("'","''")+"'"; j=lambda v: q(json.dumps(v,ensure_ascii=False,separators=(',',':')))+'::jsonb'
for x in json.load(open(sys.argv[1]))['datasets']:
    print(f"insert into public.datasets (id,section,title,description,basis,fields,key_field,keep,data,is_public,pos) values ({q(x['id'])},{q(x['section'])},{q(x['title'])},{q(x['description'])},{q(x['basis'])},{j(x['fields'])},{q(x['key_field'])},array[{','.join(q(k) for k in x['keep'])}]::text[],{j(x['data'])},{str(x['is_public']).lower()},{x['pos']}) on conflict (id) do nothing;")
