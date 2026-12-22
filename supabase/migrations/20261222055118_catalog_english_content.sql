create table app_private.product_english_copy (
  product_version_id uuid primary key references app_private.product_versions on delete cascade,
  copy jsonb not null check (jsonb_typeof(copy) = 'object')
);
alter table app_private.product_english_copy enable row level security;
grant select, insert, delete on app_private.product_english_copy to weavelink_catalog_writer;
grant select on app_private.product_english_copy to weavelink_catalog;
create policy staff_product_english_copy on app_private.product_english_copy to weavelink_catalog_writer using (true) with check (true);
create policy public_product_english_copy on app_private.product_english_copy for select to weavelink_catalog
  using (exists (select 1 from app_private.product_versions v where v.product_version_id = product_english_copy.product_version_id));

alter table app_private.material_profiles add column english jsonb not null default '{}'::jsonb;

-- Add display copy alongside the current Published versions, without rewriting their snapshots.
insert into app_private.product_english_copy (product_version_id, copy)
select v.product_version_id, translated.copy
from app_private.products p
join app_private.product_versions v on v.product_id = p.product_id and v.version = p.current_version
join (values
    ('WL-APRON', '{"name":"Apron","description":"Made-to-order apron with your company logo printed or embroidered. Reference prices vary by quantity tier.","keywords":"apron, uniform, made to order","sub_type":"Apron","collar_style":"","sleeve_style":""}'::jsonb),
    ('WL-CAP-BASEBALL', '{"name":"Baseball cap","description":"Made-to-order baseball cap with your company logo printed or embroidered. Reference prices vary by quantity tier.","keywords":"baseball cap, uniform, made to order","sub_type":"Baseball cap","collar_style":"","sleeve_style":""}'::jsonb),
    ('WL-JACKET-108', '{"name":"Uniform jacket","description":"Made-to-order uniform jacket with your company logo printed or embroidered. Reference prices vary by quantity tier. Fabric specifications come from the configured fabric profiles.","keywords":"uniform, made to order","sub_type":"Jacket","collar_style":"","sleeve_style":"Long sleeve"}'::jsonb),
    ('WL-JACKET-WINDBREAKER', '{"name":"Windbreaker","description":"Made-to-order windbreaker with your company logo printed or embroidered. Reference prices vary by quantity tier.","keywords":"windbreaker, uniform, made to order","sub_type":"Windbreaker","collar_style":"","sleeve_style":"Long sleeve"}'::jsonb),
    ('WL-POLO-002', '{"name":"Fold-over collar polo shirt","description":"Made-to-order polo shirt for company uniforms.","keywords":"uniform, made to order","sub_type":"Collared","collar_style":"Fold-over collar","sleeve_style":"Short sleeve"}'::jsonb),
    ('WL-POLO-BAND', '{"name":"Band-collar polo shirt","description":"Polo shirt with a band collar and clean, modern lines.","keywords":"polo shirt, polo, band collar, stand collar, uniform","sub_type":"Band collar","collar_style":"Band collar","sleeve_style":"Short sleeve"}'::jsonb),
    ('WL-PPE-VEST', '{"name":"Reflective safety vest","description":"Made-to-order reflective vest with your company logo printed or embroidered. Reference prices vary by quantity tier.","keywords":"reflective vest, uniform, made to order","sub_type":"Reflective","collar_style":"","sleeve_style":"Sleeveless"}'::jsonb),
    ('WL-SHIRT-003', '{"name":"Long-sleeve office shirt","description":"Made-to-order office shirt.","keywords":"uniform, made to order","sub_type":"Long sleeve","collar_style":"Point collar","sleeve_style":"Long sleeve"}'::jsonb),
    ('WL-SHIRT-SHORT', '{"name":"Short-sleeve office shirt","description":"Light, breathable short-sleeve shirt for hot environments.","keywords":"shirt, short sleeve, office, uniform","sub_type":"Short sleeve","collar_style":"Point collar","sleeve_style":"Short sleeve"}'::jsonb),
    ('WL-SPORT-TOP', '{"name":"Sports top","description":"Made-to-order sports top with your company logo printed or embroidered. Reference prices vary by quantity tier.","keywords":"sports top, uniform, made to order","sub_type":"Sports top","collar_style":"Crew neck","sleeve_style":"Short sleeve"}'::jsonb),
    ('WL-TEE-001', '{"name":"Short-sleeve crew-neck T-shirt","description":"Made-to-order crew-neck T-shirt.","keywords":"uniform, made to order","sub_type":"Crew neck","collar_style":"Crew neck","sleeve_style":"Short sleeve"}'::jsonb),
    ('WL-WORK-104', '{"name":"Workwear shirt","description":"Made-to-order workwear shirt with your company logo printed or embroidered. Reference prices vary by quantity tier. Fabric specifications come from the configured fabric profiles. Protective certification is not included.","keywords":"workwear, occupational safety","sub_type":"Long-sleeve shirt","collar_style":"","sleeve_style":"Long sleeve"}'::jsonb)
) as translated(sku,copy) on translated.sku = p.sku
where p.status = 'Published';

update app_private.material_profiles m
set english = translated.copy
from (values
    ('100% cotton', '{"label":"100% cotton","weave":"Knit","pros":["Absorbs sweat well","Soft and cool to wear","Good colour results with direct-to-garment printing"],"cons":["Wrinkles easily","May shrink slightly after washing"]}'::jsonb),
    ('65/35 cotton-polyester', '{"label":"65/35 cotton-polyester","weave":"Knit","pros":["Balances breathability and shape retention","Shrinks less than cotton"],"cons":["Less absorbent than 100% cotton"]}'::jsonb),
    ('Polyester chống nhăn', '{"label":"Wrinkle-resistant polyester","weave":"Knit","pros":["Resists wrinkles and holds its shape","Colourfast and quick-drying","Supports heat-transfer printing on light colours"],"cons":["Less breathable in hot environments"]}'::jsonb),
    ('Vải kaki bảo hộ', '{"label":"Workwear twill","weave":"Woven","pros":["Good abrasion resistance","Withstands industrial laundering"],"cons":["Thick with limited stretch"]}'::jsonb)
) as translated(material_label,copy)
where translated.material_label = m.material_label;
