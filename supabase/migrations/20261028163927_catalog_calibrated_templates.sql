-- MFG-04 S19 and MFG-05 ProductMockupTemplate calibration, canonical seed only.
create table app_private.product_mockup_templates (
  mockup_template_id uuid primary key default gen_random_uuid(),
  product_version_id uuid not null references app_private.product_versions(product_version_id),
  view_id text not null check(view_id in ('Front','Back')),
  base_asset_id uuid not null references app_private.assets(asset_id),
  surface_grid_json jsonb not null check(jsonb_typeof(surface_grid_json->'width_mm')='number'
    and jsonb_typeof(surface_grid_json->'height_mm')='number'
    and (surface_grid_json->>'width_mm')::numeric>0 and (surface_grid_json->>'height_mm')::numeric>0),
  masks_json jsonb not null default '[]', material_color_support_json jsonb not null default '{}',
  unique(product_version_id,view_id)
);
create index product_mockup_templates_asset_idx on app_private.product_mockup_templates(base_asset_id);
alter table app_private.product_mockup_templates enable row level security;
revoke all on app_private.product_mockup_templates from public,anon,authenticated,service_role;
grant select,insert,delete on app_private.product_mockup_templates to weavelink_catalog_writer;
create policy writer_templates on app_private.product_mockup_templates to weavelink_catalog_writer using(true) with check(true);
insert into app_private.product_mockup_templates(mockup_template_id,product_version_id,view_id,base_asset_id,surface_grid_json,masks_json,material_color_support_json)
select '2c5e5de0-52b3-5c14-bf6c-2471f833eb47'::uuid,'a6112bdf-4736-5cad-b741-0b1d9e731dd4'::uuid,'Front','0541bf62-6d82-5a44-afa7-b5a30b241285'::uuid,'{"height_mm":400,"width_mm":300}'::jsonb,'[]'::jsonb,'{"colors":"product-scoped","materials":"product-scoped"}'::jsonb
where exists(select 1 from app_private.product_versions where product_version_id='a6112bdf-4736-5cad-b741-0b1d9e731dd4'::uuid)
and exists(select 1 from app_private.assets where asset_id='0541bf62-6d82-5a44-afa7-b5a30b241285'::uuid);
insert into app_private.product_mockup_templates(mockup_template_id,product_version_id,view_id,base_asset_id,surface_grid_json,masks_json,material_color_support_json)
select '2f4bdb24-5904-5069-9eec-1022528243b1'::uuid,'a5cbec99-25ab-5937-80f0-3046727cd765'::uuid,'Back','4174b6be-7a59-550d-a0fe-98da7513266e'::uuid,'{"height_mm":400,"width_mm":300}'::jsonb,'[]'::jsonb,'{"colors":"product-scoped","materials":"product-scoped"}'::jsonb
where exists(select 1 from app_private.product_versions where product_version_id='a5cbec99-25ab-5937-80f0-3046727cd765'::uuid)
and exists(select 1 from app_private.assets where asset_id='4174b6be-7a59-550d-a0fe-98da7513266e'::uuid);
insert into app_private.product_mockup_templates(mockup_template_id,product_version_id,view_id,base_asset_id,surface_grid_json,masks_json,material_color_support_json)
select '312fe201-fa3a-53a3-bb8e-9f993bed17d8'::uuid,'e76dfcaf-a753-5422-85e4-b542208bb11f'::uuid,'Front','ca22b1f9-ae04-5c04-93a9-ebdf8093e4f1'::uuid,'{"height_mm":400,"width_mm":300}'::jsonb,'[]'::jsonb,'{"colors":"product-scoped","materials":"product-scoped"}'::jsonb
where exists(select 1 from app_private.product_versions where product_version_id='e76dfcaf-a753-5422-85e4-b542208bb11f'::uuid)
and exists(select 1 from app_private.assets where asset_id='ca22b1f9-ae04-5c04-93a9-ebdf8093e4f1'::uuid);
insert into app_private.product_mockup_templates(mockup_template_id,product_version_id,view_id,base_asset_id,surface_grid_json,masks_json,material_color_support_json)
select '525dc6ad-2f5e-5d54-958e-ad212b0437b5'::uuid,'426800db-f7c2-565b-ac46-4e69916cfdea'::uuid,'Back','8d30c123-a80f-5fc7-a0cd-2f56a71e4643'::uuid,'{"height_mm":400,"width_mm":300}'::jsonb,'[]'::jsonb,'{"colors":"product-scoped","materials":"product-scoped"}'::jsonb
where exists(select 1 from app_private.product_versions where product_version_id='426800db-f7c2-565b-ac46-4e69916cfdea'::uuid)
and exists(select 1 from app_private.assets where asset_id='8d30c123-a80f-5fc7-a0cd-2f56a71e4643'::uuid);
insert into app_private.product_mockup_templates(mockup_template_id,product_version_id,view_id,base_asset_id,surface_grid_json,masks_json,material_color_support_json)
select '894a692e-ed96-5885-94ee-a5fcc110f3db'::uuid,'43f4d619-a3f7-593c-b4a6-44ab4449e96a'::uuid,'Back','8f3f52b4-2b7d-58d5-971d-254bea638c92'::uuid,'{"height_mm":400,"width_mm":300}'::jsonb,'[]'::jsonb,'{"colors":"product-scoped","materials":"product-scoped"}'::jsonb
where exists(select 1 from app_private.product_versions where product_version_id='43f4d619-a3f7-593c-b4a6-44ab4449e96a'::uuid)
and exists(select 1 from app_private.assets where asset_id='8f3f52b4-2b7d-58d5-971d-254bea638c92'::uuid);
insert into app_private.product_mockup_templates(mockup_template_id,product_version_id,view_id,base_asset_id,surface_grid_json,masks_json,material_color_support_json)
select '8a84dc48-4c99-52e8-93e2-70bef57fd104'::uuid,'426800db-f7c2-565b-ac46-4e69916cfdea'::uuid,'Front','307df0ae-538f-5d43-96c7-d0df3cb26c9c'::uuid,'{"height_mm":400,"width_mm":300}'::jsonb,'[]'::jsonb,'{"colors":"product-scoped","materials":"product-scoped"}'::jsonb
where exists(select 1 from app_private.product_versions where product_version_id='426800db-f7c2-565b-ac46-4e69916cfdea'::uuid)
and exists(select 1 from app_private.assets where asset_id='307df0ae-538f-5d43-96c7-d0df3cb26c9c'::uuid);
insert into app_private.product_mockup_templates(mockup_template_id,product_version_id,view_id,base_asset_id,surface_grid_json,masks_json,material_color_support_json)
select 'd7ac785f-2886-5aba-a154-ae7128d345d4'::uuid,'43f4d619-a3f7-593c-b4a6-44ab4449e96a'::uuid,'Front','94a78599-b772-5b16-93d1-f53de2c75f7c'::uuid,'{"height_mm":400,"width_mm":300}'::jsonb,'[]'::jsonb,'{"colors":"product-scoped","materials":"product-scoped"}'::jsonb
where exists(select 1 from app_private.product_versions where product_version_id='43f4d619-a3f7-593c-b4a6-44ab4449e96a'::uuid)
and exists(select 1 from app_private.assets where asset_id='94a78599-b772-5b16-93d1-f53de2c75f7c'::uuid);
insert into app_private.product_mockup_templates(mockup_template_id,product_version_id,view_id,base_asset_id,surface_grid_json,masks_json,material_color_support_json)
select 'dc122b58-4408-5c39-aa95-ce1d06724ef0'::uuid,'e76dfcaf-a753-5422-85e4-b542208bb11f'::uuid,'Back','b58b311c-c886-5086-b5da-ba2083b8151a'::uuid,'{"height_mm":400,"width_mm":300}'::jsonb,'[]'::jsonb,'{"colors":"product-scoped","materials":"product-scoped"}'::jsonb
where exists(select 1 from app_private.product_versions where product_version_id='e76dfcaf-a753-5422-85e4-b542208bb11f'::uuid)
and exists(select 1 from app_private.assets where asset_id='b58b311c-c886-5086-b5da-ba2083b8151a'::uuid);
insert into app_private.product_mockup_templates(mockup_template_id,product_version_id,view_id,base_asset_id,surface_grid_json,masks_json,material_color_support_json)
select 'e17b0d77-9e22-59a5-a44c-a568dd625295'::uuid,'a5cbec99-25ab-5937-80f0-3046727cd765'::uuid,'Front','207d3905-0176-52c3-b495-711ee59ad1b2'::uuid,'{"height_mm":400,"width_mm":300}'::jsonb,'[]'::jsonb,'{"colors":"product-scoped","materials":"product-scoped"}'::jsonb
where exists(select 1 from app_private.product_versions where product_version_id='a5cbec99-25ab-5937-80f0-3046727cd765'::uuid)
and exists(select 1 from app_private.assets where asset_id='207d3905-0176-52c3-b495-711ee59ad1b2'::uuid);
insert into app_private.product_mockup_templates(mockup_template_id,product_version_id,view_id,base_asset_id,surface_grid_json,masks_json,material_color_support_json)
select 'e89e7ee7-d3d6-5c0c-a9aa-5a9dfd53485f'::uuid,'a6112bdf-4736-5cad-b741-0b1d9e731dd4'::uuid,'Back','94314e2e-1710-5d0b-ad26-61f0ac7edfee'::uuid,'{"height_mm":400,"width_mm":300}'::jsonb,'[]'::jsonb,'{"colors":"product-scoped","materials":"product-scoped"}'::jsonb
where exists(select 1 from app_private.product_versions where product_version_id='a6112bdf-4736-5cad-b741-0b1d9e731dd4'::uuid)
and exists(select 1 from app_private.assets where asset_id='94314e2e-1710-5d0b-ad26-61f0ac7edfee'::uuid);
insert into app_private.product_mockup_templates(mockup_template_id,product_version_id,view_id,base_asset_id,surface_grid_json,masks_json,material_color_support_json)
select 'eec31bde-4e3b-5812-9c23-70c98d72429f'::uuid,'3f0b17ce-d4a3-5b42-bca3-eb504eaa9457'::uuid,'Front','e778c631-5dc0-53b8-ba9e-624eaceae2a6'::uuid,'{"height_mm":400,"width_mm":300}'::jsonb,'[]'::jsonb,'{"colors":"product-scoped","materials":"product-scoped"}'::jsonb
where exists(select 1 from app_private.product_versions where product_version_id='3f0b17ce-d4a3-5b42-bca3-eb504eaa9457'::uuid)
and exists(select 1 from app_private.assets where asset_id='e778c631-5dc0-53b8-ba9e-624eaceae2a6'::uuid);
insert into app_private.product_mockup_templates(mockup_template_id,product_version_id,view_id,base_asset_id,surface_grid_json,masks_json,material_color_support_json)
select 'f63690f2-72a6-5398-a85c-6fa25a6d3c53'::uuid,'3f0b17ce-d4a3-5b42-bca3-eb504eaa9457'::uuid,'Back','51fd7abe-ca31-5e67-b254-baf422352123'::uuid,'{"height_mm":400,"width_mm":300}'::jsonb,'[]'::jsonb,'{"colors":"product-scoped","materials":"product-scoped"}'::jsonb
where exists(select 1 from app_private.product_versions where product_version_id='3f0b17ce-d4a3-5b42-bca3-eb504eaa9457'::uuid)
and exists(select 1 from app_private.assets where asset_id='51fd7abe-ca31-5e67-b254-baf422352123'::uuid);
create trigger guard_snapshot before insert or update or delete on app_private.product_mockup_templates for each row execute function app_private.guard_catalog_snapshot();
