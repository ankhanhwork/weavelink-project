begin;
set local role weavelink_catalog_writer;
do $$
declare id uuid:=gen_random_uuid(); vid uuid:=gen_random_uuid();
begin
  insert into app_private.products(product_id,sku,status,current_version) values(id,'ROLLBACK-MFG04-'||id,'Draft',1);
  insert into app_private.product_versions(product_version_id,product_id,version,name) values(vid,id,1,'Rollback test');
  begin
    update app_private.product_versions set name='Mutated' where product_version_id=vid;
    raise exception 'Immutable snapshot test failed';
  exception when check_violation or insufficient_privilege then null; end;
  begin
    update app_private.products set status='Hidden',current_version=2 where product_id=id;
    raise exception 'Draft hide test failed';
  exception when check_violation then null; end;
  insert into app_private.product_versions(product_id,version,name) values(id,2,'Incomplete publication');
  begin
    update app_private.products set status='Published',current_version=2 where product_id=id;
    set constraints all immediate;
    raise exception 'Incomplete publication test failed';
  exception when check_violation then null; end;
  delete from app_private.product_versions where product_id=id;
  delete from app_private.products where product_id=id;
end $$;
reset role;
do $$ begin
  if has_table_privilege('anon','app_private.products','insert') or
     has_table_privilege('weavelink_catalog_admin','app_private.products','update') or
     has_table_privilege('weavelink_catalog_writer','app_private.users','update') then
    raise exception 'Privilege isolation failed';
  end if;
end $$;
rollback;
