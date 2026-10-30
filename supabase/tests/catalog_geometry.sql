begin;
set local role weavelink_catalog_writer;
do $$
declare p uuid:=gen_random_uuid(); v uuid:=gen_random_uuid(); t app_private.product_mockup_templates;
begin
  select x.* into strict t from app_private.product_mockup_templates x join app_private.assets a on a.asset_id=x.base_asset_id where x.view_id='Front' limit 1;
  insert into app_private.products(product_id,sku,status,current_version) values(p,'GEOMETRY-'||p,'Draft',1);
  insert into app_private.product_versions(product_version_id,product_id,version,name) values(v,p,1,'Synthetic geometry');
  insert into app_private.product_sizes(product_version_id,size_label,display_order) values(v,'M',0);
  insert into app_private.product_mockup_templates(product_version_id,view_id,base_asset_id,surface_grid_json,masks_json,material_color_support_json)
    values(v,'Front',t.base_asset_id,t.surface_grid_json,t.masks_json,t.material_color_support_json);
  begin
    insert into app_private.print_areas(product_version_id,size_label,side,width_mm,height_mm,origin_x_mm,origin_y_mm)
      values(v,'M','Front',(t.surface_grid_json->>'width_mm')::numeric,(t.surface_grid_json->>'height_mm')::numeric,1,0);
    set constraints all immediate;
    raise exception 'Out-of-surface rectangle accepted';
  exception when check_violation then null; end;
  insert into app_private.print_areas(product_version_id,size_label,side,width_mm,height_mm,origin_x_mm,origin_y_mm)
    values(v,'M','Front',(t.surface_grid_json->>'width_mm')::numeric,(t.surface_grid_json->>'height_mm')::numeric,0,0);
  set constraints all immediate;
  begin
    update app_private.product_mockup_templates set surface_grid_json='{"width_mm":1,"height_mm":1}' where product_version_id=v;
    raise exception 'Template snapshot changed';
  exception when check_violation or insufficient_privilege then null; end;
end $$;
rollback;
