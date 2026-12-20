-- Photo-calibrated print zones for the 12 published catalog products.
-- Coordinates are millimetres from the top centre of each existing print area.
-- Preserve historical versions and any matching rollout already saved in Staff.
set local weavelink.catalog_bootstrap = 'on';

create temp table zone_input (
  sku text primary key,
  areas jsonb not null,
  shapes jsonb not null
) on commit drop;

insert into zone_input values
  ('WL-APRON', '[["Front",400,800]]'::jsonb, '[{"side":"Front","mode":"allow","label":"Garment body","points":[[-165,0],[162,0],[188,122],[200,143],[200,800],[-200,800],[-200,139],[-190,122]]},
    {"side":"Front","mode":"block","label":"Pocket","points":[[-177,395],[174,395],[174,577],[128,626],[-133,626],[-177,577]]}]'::jsonb),
  ('WL-CAP-BASEBALL', '[["Front",120,60]]'::jsonb, '[{"side":"Front","mode":"allow","label":"Garment body","points":[[-60,0],[60,0],[60,60],[-60,60]]}]'::jsonb),
  ('WL-JACKET-108', '[["Front",490,580],["Back",510,640]]'::jsonb, '[{"side":"Front","mode":"allow","label":"Garment body","points":[[-233,1],[-230,0],[-60,0],[-46,20],[-1,53],[44,20],[58,0],[228,0],[231,1],[212,150],[238,427],[238,576],[-240,576],[-240,427],[-214,150]]},
    {"side":"Back","mode":"allow","label":"Garment body","points":[[-233,3],[-226,0],[224,0],[231,3],[212,152],[238,429],[238,578],[-240,578],[-240,429],[-214,152]]},
    {"side":"Front","mode":"block","label":"Zip","points":[[-12,22],[9,22],[9,578],[-12,578]]},
    {"side":"Front","mode":"block","label":"Pocket","points":[[-215,331],[-200,331],[-200,498],[-215,498]]},
    {"side":"Front","mode":"block","label":"Pocket","points":[[195,331],[209,331],[209,498],[195,498]]}]'::jsonb),
  ('WL-JACKET-WINDBREAKER', '[["Front",520,620],["Back",520,590]]'::jsonb, '[{"side":"Front","mode":"allow","label":"Garment body","points":[[-235,0],[-126,0],[-59,29],[-1,49],[57,29],[125,0],[234,0],[215,170],[236,439],[226,600],[-227,600],[-237,439],[-217,170]]},
    {"side":"Back","mode":"allow","label":"Garment body","points":[[-224,0],[-127,0],[-88,48],[-2,60],[84,48],[123,0],[220,0],[204,148],[223,405],[214,558],[-218,558],[-227,405],[-208,148]]},
    {"side":"Front","mode":"block","label":"Zip","points":[[-13,24],[9,24],[9,598],[-13,598]]},
    {"side":"Front","mode":"block","label":"Pocket","points":[[-183,351],[-158,354],[-179,507],[-205,505]]},
    {"side":"Front","mode":"block","label":"Pocket","points":[[157,354],[179,351],[202,505],[177,507]]}]'::jsonb),
  ('WL-POLO-002', '[["Front",440,580],["Back",440,640]]'::jsonb, '[{"side":"Front","mode":"allow","label":"Garment body","points":[[-220,580],[-220,0],[-83,0],[-69,32],[-8,50],[54,32],[68,0],[220,0],[220,580]]},
    {"side":"Back","mode":"allow","label":"Garment body","points":[[-220,640],[-220,0],[220,0],[220,640]]},
    {"side":"Front","mode":"block","label":"Button placket","points":[[-26,25],[14,25],[14,179],[-26,179]]}]'::jsonb),
  ('WL-POLO-BAND', '[["Front",440,580],["Back",440,640]]'::jsonb, '[{"side":"Front","mode":"allow","label":"Garment body","points":[[-220,580],[-220,0],[-40,0],[-1,18],[38,0],[220,0],[220,580]]},
    {"side":"Back","mode":"allow","label":"Garment body","points":[[-220,640],[-220,0],[220,0],[220,640]]},
    {"side":"Front","mode":"block","label":"Button placket","points":[[-18,10],[19,10],[19,151],[-18,151]]}]'::jsonb),
  ('WL-PPE-VEST', '[["Back",410,590],["Front",300,400]]'::jsonb, '[{"side":"Front","mode":"allow","label":"Garment body","points":[[92,0],[150,0],[150,400],[12,400],[12,272],[66,95]]},
    {"side":"Front","mode":"allow","label":"Garment body","points":[[-150,400],[-150,0],[-94,0],[-68,95],[-15,272],[-15,400]]},
    {"side":"Back","mode":"allow","label":"Garment body","points":[[-205,590],[-205,0],[205,0],[205,590]]},
    {"side":"Front","mode":"block","label":"Zip","points":[[-19,400],[-19,272],[11,272],[11,400]]},
    {"side":"Front","mode":"block","label":"Chest pocket","points":[[-150,400],[-150,259],[-75,259],[-75,400]]},
    {"side":"Front","mode":"block","label":"Chest pocket","points":[[67,400],[67,259],[150,259],[150,400]]}]'::jsonb),
  ('WL-SHIRT-003', '[["Front",480,750],["Back",490,790]]'::jsonb, '[{"side":"Front","mode":"allow","label":"Garment body","points":[[-217,0],[-58,0],[-57,1],[-5,28],[47,1],[47,0],[196,0],[177,120],[175,375],[177,538],[121,562],[51,571],[-62,571],[-132,562],[-188,540],[-188,375],[-186,120]]},
    {"side":"Back","mode":"allow","label":"Garment body","points":[[-216,0],[210,0],[186,131],[186,387],[189,554],[133,580],[58,591],[-58,591],[-130,580],[-188,556],[-188,387],[-186,131]]},
    {"side":"Front","mode":"block","label":"Button placket","points":[[-20,3],[12,3],[12,580],[-20,580]]}]'::jsonb),
  ('WL-SHIRT-SHORT', '[["Front",460,690],["Back",460,720]]'::jsonb, '[{"side":"Front","mode":"allow","label":"Garment body","points":[[-230,0],[-78,0],[-70,15],[-5,49],[59,15],[67,0],[230,0],[230,668],[182,690],[181,690],[-191,690],[-193,690],[-230,673]]},
    {"side":"Back","mode":"allow","label":"Garment body","points":[[-230,0],[230,0],[230,663],[180,686],[80,700],[-93,700],[-193,686],[-230,669]]},
    {"side":"Front","mode":"block","label":"Button placket","points":[[-25,690],[-25,12],[16,12],[16,690]]}]'::jsonb),
  ('WL-SPORT-TOP', '[["Back",430,600],["Front",406,570]]'::jsonb, '[{"side":"Front","mode":"allow","label":"Garment body","points":[[-203,570],[-203,0],[-56,0],[-49,8],[-2,29],[45,8],[53,0],[203,0],[203,570]]},
    {"side":"Back","mode":"allow","label":"Garment body","points":[[-215,600],[-215,0],[215,0],[215,600]]}]'::jsonb),
  ('WL-TEE-001', '[["Front",430,570],["Back",430,590]]'::jsonb, '[{"side":"Front","mode":"allow","label":"Garment body","points":[[-215,570],[-215,2],[-209,0],[-62,0],[-54,7],[-3,21],[48,7],[56,0],[201,0],[215,4],[215,570]]},
    {"side":"Back","mode":"allow","label":"Garment body","points":[[-215,590],[-215,2],[-207,0],[202,0],[215,4],[215,590]]}]'::jsonb),
  ('WL-WORK-104', '[["Back",530,740],["Front",500,700]]'::jsonb, '[{"side":"Front","mode":"allow","label":"Garment body","points":[[-222,0],[-45,0],[-7,23],[32,0],[208,0],[204,171],[209,562],[147,593],[65,608],[-79,608],[-160,593],[-222,562],[-218,171]]},
    {"side":"Back","mode":"allow","label":"Garment body","points":[[-229,0],[227,0],[222,175],[227,589],[161,622],[75,637],[-77,637],[-163,622],[-229,589],[-224,175]]},
    {"side":"Front","mode":"block","label":"Button placket","points":[[-23,9],[12,9],[12,616],[-23,616]]},
    {"side":"Front","mode":"block","label":"Chest pocket","points":[[-171,112],[-52,112],[-52,232],[-70,251],[-151,251],[-171,233]]},
    {"side":"Front","mode":"block","label":"Chest pocket","points":[[38,112],[157,112],[157,233],[139,251],[55,251],[38,233]]}]'::jsonb);

-- Lock in a stable order and reject missing products, changed calibration or
-- existing custom rules that differ from the approved rollout.
do $$
begin
  perform p.product_id
  from app_private.products p join zone_input i on i.sku=p.sku
  order by p.product_id
  for update of p;
end $$;

create temp table zone_target on commit drop as
select i.sku,
  (select jsonb_agg(a order by a) from jsonb_array_elements(i.areas) a) as areas,
  (select jsonb_agg(s order by s) from jsonb_array_elements(i.shapes) s) as shapes,
  p.product_id, p.current_version, v.product_version_id as old_id,
  coalesce((
    select jsonb_agg(distinct jsonb_build_array(a.side,a.width_mm,a.height_mm)
      order by jsonb_build_array(a.side,a.width_mm,a.height_mm))
    from app_private.print_areas a where a.product_version_id=v.product_version_id
  ),'[]'::jsonb) as old_areas,
  coalesce((
    select jsonb_agg(shape order by shape)
    from (
      select jsonb_build_object('side',s.side,'mode',s.mode,'label',s.label,'points',s.points) as shape
      from app_private.print_shapes s where s.product_version_id=v.product_version_id
    ) current_shapes
  ),'[]'::jsonb) as old_shapes
from zone_input i
left join app_private.products p on p.sku=i.sku and p.status='Published'
left join app_private.product_versions v on v.product_id=p.product_id and v.version=p.current_version;

do $$
declare
  conflict_sku text;
begin
  select sku into conflict_sku from zone_target
  where old_id is null or old_areas <> areas
     or (old_shapes <> '[]'::jsonb and old_shapes <> shapes)
  order by sku limit 1;
  if found then
    raise exception 'Catalog print zones: missing published product, changed print dimensions or different custom shapes for %', conflict_sku;
  end if;
end $$;

create temp table zone_plan on commit drop as
select *,gen_random_uuid() as new_id from zone_target where old_shapes='[]'::jsonb;

insert into app_private.product_versions (product_version_id,product_id,version,name,description,category,branch,sub_type,base_unit_price_vnd,min_order_quantity,max_units_per_order,keywords,merge_enabled,small_order_max_quantity,production_type_key,subcategory_code,audience,collar_style,sleeve_style,individual_min_quantity,unit_cost_vnd)
select z.new_id,v.product_id,v.version+1,v.name,v.description,v.category,v.branch,v.sub_type,v.base_unit_price_vnd,v.min_order_quantity,v.max_units_per_order,v.keywords,v.merge_enabled,v.small_order_max_quantity,v.production_type_key,v.subcategory_code,v.audience,v.collar_style,v.sleeve_style,v.individual_min_quantity,v.unit_cost_vnd
from zone_plan z join app_private.product_versions v on v.product_version_id=z.old_id;

insert into app_private.volume_pricing_tiers (product_version_id,quantity_from,quantity_to,unit_price_vnd)
select z.new_id,v.quantity_from,v.quantity_to,v.unit_price_vnd
from zone_plan z join app_private.volume_pricing_tiers v on v.product_version_id=z.old_id;

insert into app_private.product_sizes (product_version_id,size_label,display_order)
select z.new_id,v.size_label,v.display_order
from zone_plan z join app_private.product_sizes v on v.product_version_id=z.old_id;

insert into app_private.product_colors (product_version_id,color_label,display_order)
select z.new_id,v.color_label,v.display_order
from zone_plan z join app_private.product_colors v on v.product_version_id=z.old_id;

insert into app_private.product_materials (product_version_id,material_profile_id,material_label_snapshot,option_surcharge_vnd)
select z.new_id,v.material_profile_id,v.material_label_snapshot,v.option_surcharge_vnd
from zone_plan z join app_private.product_materials v on v.product_version_id=z.old_id;

insert into app_private.product_options (product_version_id,option_type,option_value,print_method_id,option_surcharge_vnd)
select z.new_id,v.option_type,v.option_value,v.print_method_id,v.option_surcharge_vnd
from zone_plan z join app_private.product_options v on v.product_version_id=z.old_id;

insert into app_private.print_areas (product_version_id,size_label,side,width_mm,height_mm,origin_x_mm,origin_y_mm)
select z.new_id,v.size_label,v.side,v.width_mm,v.height_mm,v.origin_x_mm,v.origin_y_mm
from zone_plan z join app_private.print_areas v on v.product_version_id=z.old_id;

insert into app_private.product_images (product_version_id,asset_id,display_order)
select z.new_id,v.asset_id,v.display_order
from zone_plan z join app_private.product_images v on v.product_version_id=z.old_id;

insert into app_private.product_mockup_templates (product_version_id,view_id,base_asset_id,surface_grid_json,masks_json,material_color_support_json)
select z.new_id,v.view_id,v.base_asset_id,v.surface_grid_json,v.masks_json,v.material_color_support_json
from zone_plan z join app_private.product_mockup_templates v on v.product_version_id=z.old_id;

insert into app_private.size_charts (product_version_id,audience,unit,measurements_json,tolerance)
select z.new_id,v.audience,v.unit,v.measurements_json,v.tolerance
from zone_plan z join app_private.size_charts v on v.product_version_id=z.old_id;

insert into app_private.product_material_colors (product_version_id,material_profile_id,color_id)
select z.new_id,v.material_profile_id,v.color_id
from zone_plan z join app_private.product_material_colors v on v.product_version_id=z.old_id;

insert into app_private.print_shapes(product_version_id,side,mode,label,points,display_order)
select z.new_id,s.value->>'side',s.value->>'mode',s.value->>'label',s.value->'points',
  row_number() over(partition by z.new_id,s.value->>'side' order by s.ordinality)-1
from zone_plan z cross join lateral jsonb_array_elements(z.shapes) with ordinality s(value,ordinality);

update app_private.products p set current_version=z.current_version+1
from zone_plan z where p.product_id=z.product_id and p.current_version=z.current_version;

set constraints all immediate;
