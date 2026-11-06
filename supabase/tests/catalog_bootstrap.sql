begin;
set local weavelink.catalog_bootstrap='on';
do $$
declare source_id uuid; p uuid:=gen_random_uuid(); v uuid:=gen_random_uuid(); t text; key text;
begin
  select pv.product_version_id into strict source_id from app_private.product_versions pv join app_private.products x using(product_id)
    where x.status='Published' and pv.version=x.current_version limit 1;
  insert into app_private.products(product_id,sku,status,current_version) values(p,'BOOTSTRAP-'||p,'Published',1);
  insert into app_private.product_versions select (jsonb_populate_record(null::app_private.product_versions,
    to_jsonb(s)||jsonb_build_object('product_id',p,'product_version_id',v,'version',1))).*
    from app_private.product_versions s where s.product_version_id=source_id;
  for t,key in select * from (values
    ('product_sizes','product_size_id'),('product_colors','product_color_id'),('product_materials','product_material_id'),
    ('volume_pricing_tiers','tier_id'),('product_options','product_option_id'),('print_areas','print_area_id'),
    ('product_images','product_image_id'),('product_mockup_templates','mockup_template_id')) as tables(t,k) loop
    execute format('insert into app_private.%I select (jsonb_populate_record(null::app_private.%I,to_jsonb(s)||jsonb_build_object(%L,gen_random_uuid(),''product_version_id'',$2))).* from app_private.%I s where s.product_version_id=$1',t,t,key,t)
      using source_id,v;
  end loop;
  set constraints all immediate;
  assert (select current_version=1 and ever_published from app_private.products where product_id=p);
  assert not pg_has_role('weavelink_web','postgres','member');
  set local role weavelink_catalog_writer;
  begin
    insert into app_private.products(sku,status,current_version) values('FORBIDDEN-'||gen_random_uuid(),'Published',1);
    raise exception 'Runtime role bypassed lifecycle via bootstrap setting';
  exception when check_violation then null; end;
end $$;
rollback;
