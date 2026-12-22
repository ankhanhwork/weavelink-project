-- Owner request 2026-12-22: print areas reach close to the hem on every product, and artwork must stay on the garment body.
-- Points are millimetres from the top centre of the print surface, traced on all published photos and kept inside the
-- smallest garment of each style. The "Print boundary" row is the enforced outline; block rows are the no-print zones.
-- Earlier versions keep their own areas and shapes, so designs already accepted are not re-judged.
set local weavelink.catalog_bootstrap = 'on';

create temp table zone_input(sku text primary key,expected jsonb not null,areas jsonb not null,shapes jsonb not null) on commit drop;
insert into zone_input values
  ('WL-JACKET-WINDBREAKER','[["Back",520,590],["Front",520,620]]','[["Front",452,540],["Back",432,520]]','[{"side":"Front","mode":"allow","label":"Print boundary","points":[[-222,8],[-136,8],[-66,40],[-1,62],[64,40],[134,8],[220,8],[204,170],[222,440],[220,540],[-222,540],[-226,440],[-206,170]]},
    {"side":"Front","mode":"block","label":"Zip","points":[[-20,0],[20,0],[20,540],[-20,540]]},
    {"side":"Front","mode":"block","label":"Pocket","points":[[-190,340],[-146,344],[-168,518],[-216,515]]},
    {"side":"Front","mode":"block","label":"Pocket","points":[[144,344],[188,340],[214,515],[166,518]]},
    {"side":"Back","mode":"allow","label":"Print boundary","points":[[-212,0],[-136,0],[-96,58],[-2,72],[92,58],[132,0],[208,0],[192,150],[210,405],[204,520],[-208,520],[-216,405],[-196,150]]}]'),
  ('WL-JACKET-108','[["Back",510,640],["Front",490,580]]','[["Front",444,505],["Back",456,556]]','[{"side":"Front","mode":"allow","label":"Print boundary","points":[[-222,0],[-104,0],[-88,62],[88,62],[106,0],[214,0],[200,150],[206,430],[206,505],[-214,505],[-214,430],[-204,150]]},
    {"side":"Front","mode":"block","label":"Zip","points":[[-20,0],[20,0],[20,505],[-20,505]]},
    {"side":"Front","mode":"block","label":"Pocket","points":[[-214,316],[-188,316],[-188,505],[-214,505]]},
    {"side":"Front","mode":"block","label":"Pocket","points":[[182,316],[206,316],[206,505],[182,505]]},
    {"side":"Back","mode":"allow","label":"Print boundary","points":[[-222,0],[216,0],[202,150],[226,430],[226,556],[-228,556],[-228,430],[-204,150]]}]'),
  ('WL-WORK-104','[["Back",530,740],["Front",500,700]]','[["Front",420,588],["Back",432,574]]','[{"side":"Front","mode":"allow","label":"Print boundary","points":[[-210,0],[-76,0],[-66,46],[68,46],[80,0],[196,0],[190,170],[192,540],[140,568],[60,588],[-70,588],[-145,570],[-206,542],[-206,170]]},
    {"side":"Front","mode":"block","label":"Button placket","points":[[-28,0],[24,0],[24,588],[-28,588]]},
    {"side":"Front","mode":"block","label":"Chest pocket","points":[[-186,102],[-40,102],[-40,284],[-186,284]]},
    {"side":"Front","mode":"block","label":"Chest pocket","points":[[28,102],[186,102],[186,284],[28,284]]},
    {"side":"Back","mode":"allow","label":"Print boundary","points":[[-216,0],[212,0],[208,170],[208,532],[140,558],[60,574],[-60,574],[-140,560],[-212,535],[-212,170]]}]'),
  ('WL-POLO-002','[["Back",440,640],["Front",440,580]]','[["Front",480,640],["Back",484,602]]','[{"side":"Front","mode":"allow","label":"Print boundary","points":[[-218,0],[-106,0],[-88,54],[82,54],[100,0],[204,0],[204,120],[212,220],[212,640],[-240,640],[-240,220],[-222,120]]},
    {"side":"Front","mode":"block","label":"Button placket","points":[[-32,0],[20,0],[20,187],[-32,187]]},
    {"side":"Back","mode":"allow","label":"Print boundary","points":[[-226,0],[212,0],[206,120],[212,220],[212,602],[-242,602],[-242,220],[-226,120]]}]'),
  ('WL-POLO-BAND','[["Back",440,640],["Front",440,580]]','[["Front",484,638],["Back",484,640]]','[{"side":"Front","mode":"allow","label":"Print boundary","points":[[-220,0],[-76,0],[-40,20],[-24,30],[25,30],[42,20],[72,0],[214,0],[212,120],[232,240],[232,638],[-242,638],[-242,240],[-222,120]]},
    {"side":"Front","mode":"block","label":"Button placket","points":[[-28,0],[26,0],[26,160],[-28,160]]},
    {"side":"Back","mode":"allow","label":"Print boundary","points":[[-222,0],[220,0],[216,120],[234,240],[234,640],[-242,640],[-242,240],[-220,120]]}]'),
  ('WL-SHIRT-003','[["Back",490,790],["Front",480,750]]','[["Front",400,558],["Back",400,566]]','[{"side":"Front","mode":"allow","label":"Print boundary","points":[[-200,0],[-78,0],[-66,38],[62,38],[72,0],[182,0],[166,120],[162,330],[164,525],[110,548],[50,558],[-60,558],[-120,548],[-174,528],[-174,330],[-176,120]]},
    {"side":"Front","mode":"block","label":"Button placket","points":[[-28,0],[24,0],[24,558],[-28,558]]},
    {"side":"Back","mode":"allow","label":"Print boundary","points":[[-200,0],[194,0],[172,130],[172,340],[172,532],[120,555],[55,566],[-55,566],[-120,555],[-176,532],[-176,340],[-176,130]]}]'),
  ('WL-SHIRT-SHORT','[["Back",460,720],["Front",460,690]]','[["Front",500,724],["Back",500,732]]','[{"side":"Front","mode":"allow","label":"Print boundary","points":[[-222,0],[-100,0],[-80,62],[72,62],[92,0],[212,0],[212,120],[224,280],[232,690],[150,712],[50,724],[-60,724],[-165,712],[-250,692],[-250,280],[-226,120]]},
    {"side":"Front","mode":"block","label":"Button placket","points":[[-32,0],[24,0],[24,724],[-32,724]]},
    {"side":"Back","mode":"allow","label":"Print boundary","points":[[-224,0],[214,0],[214,120],[230,280],[238,700],[150,722],[60,732],[-70,732],[-160,722],[-250,702],[-250,280],[-226,120]]}]'),
  ('WL-SPORT-TOP','[["Front",406,570],["Back",430,600]]','[["Front",472,645],["Back",472,644]]','[{"side":"Front","mode":"allow","label":"Print boundary","points":[[-215,0],[-108,0],[-92,22],[-66,42],[-34,56],[34,56],[66,42],[90,22],[106,0],[208,0],[208,120],[228,240],[232,645],[-236,645],[-236,240],[-218,120]]},
    {"side":"Back","mode":"allow","label":"Print boundary","points":[[-215,0],[208,0],[208,120],[228,240],[232,644],[-236,644],[-236,240],[-218,120]]}]'),
  ('WL-TEE-001','[["Back",430,590],["Front",430,570]]','[["Front",464,635],["Back",464,618]]','[{"side":"Front","mode":"allow","label":"Print boundary","points":[[-205,0],[-108,0],[-92,22],[-66,42],[-34,54],[34,54],[66,42],[90,22],[106,0],[195,0],[205,120],[225,240],[232,635],[-232,635],[-232,240],[-212,120]]},
    {"side":"Back","mode":"allow","label":"Print boundary","points":[[-205,0],[195,0],[205,120],[225,240],[232,618],[-232,618],[-232,240],[-212,120]]}]'),
  ('WL-PPE-VEST','[["Front",300,400],["Back",410,590]]','[["Front",544,641],["Back",540,641]]','[{"side":"Front","mode":"allow","label":"Print boundary","points":[[-195,0],[-87,0],[-66,74],[-31,205],[-31,227],[31,227],[31,205],[64,74],[86,0],[189,0],[202,156],[228,223],[266,270],[266,641],[-272,641],[-272,270],[-233,223],[-208,156]]},
    {"side":"Front","mode":"block","label":"Zip","points":[[-28,195],[23,195],[23,578],[-28,578]]},
    {"side":"Front","mode":"block","label":"Front opening","points":[[-31,578],[23,578],[61,641],[-61,641]]},
    {"side":"Front","mode":"block","label":"Chest pocket","points":[[-211,188],[-55,188],[-55,384],[-211,384]]},
    {"side":"Front","mode":"block","label":"Chest pocket","points":[[42,188],[203,188],[203,384],[42,384]]},
    {"side":"Front","mode":"block","label":"Reflective band","points":[[-272,284],[266,284],[266,350],[-272,350]]},
    {"side":"Front","mode":"block","label":"Reflective band","points":[[-272,459],[266,459],[266,525],[-272,525]]},
    {"side":"Back","mode":"allow","label":"Print boundary","points":[[-202,0],[198,0],[195,156],[227,223],[266,270],[266,641],[-270,641],[-270,270],[-231,223],[-202,156]]},
    {"side":"Back","mode":"block","label":"Reflective band","points":[[-270,278],[266,278],[266,350],[-270,350]]},
    {"side":"Back","mode":"block","label":"Reflective band","points":[[-270,425],[266,425],[266,523],[-270,523]]}]'),
  ('WL-CAP-BASEBALL','[["Front",120,60]]','[["Front",120,78]]','[{"side":"Front","mode":"allow","label":"Print boundary","points":[[-60,5],[60,5],[60,78],[-60,78]]}]'),
  ('WL-APRON','[["Front",400,800]]','[["Front",672,975]]','[{"side":"Front","mode":"allow","label":"Print boundary","points":[[-146,0],[144,0],[172,120],[215,200],[320,310],[334,330],[334,975],[-336,975],[-336,330],[-322,310],[-220,200],[-174,120]]},
    {"side":"Front","mode":"block","label":"Pocket","points":[[-186,385],[184,385],[184,586],[138,636],[-142,636],[-186,586]]}]');

do $$ begin perform 1 from app_private.products p join zone_input i on i.sku=p.sku order by p.product_id for update of p; end $$;

create temp table zone_plan on commit drop as
select i.*,p.product_id,p.current_version,v.product_version_id as old_id,gen_random_uuid() as new_id
from zone_input i left join app_private.products p on p.sku=i.sku and p.status='Published'
left join app_private.product_versions v on v.product_id=p.product_id and v.version=p.current_version;

-- Stop instead of overwriting print areas that Staff changed after these outlines were measured.
do $$ declare s text; begin
  select z.sku into s from zone_plan z where z.old_id is null
    or exists(select 1 from app_private.print_areas a where a.product_version_id=z.old_id
      and not z.expected @> jsonb_build_array(jsonb_build_array(a.side,a.width_mm,a.height_mm)))
    or exists(select 1 from jsonb_array_elements(z.areas) x where not exists(select 1 from app_private.print_areas a where a.product_version_id=z.old_id and a.side=x->>0));
  if found then raise exception 'Print area to hem: missing published product or changed print areas for %',s; end if;
end $$;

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
select z.new_id,v.size_label,v.side,(a.value->>1)::numeric,(a.value->>2)::numeric,v.origin_x_mm,v.origin_y_mm
from zone_plan z join app_private.print_areas v on v.product_version_id=z.old_id
join lateral jsonb_array_elements(z.areas) a(value) on a.value->>0=v.side;

insert into app_private.product_images (product_version_id,asset_id,display_order)
select z.new_id,v.asset_id,v.display_order
from zone_plan z join app_private.product_images v on v.product_version_id=z.old_id;

insert into app_private.product_mockup_templates (product_version_id,view_id,base_asset_id,surface_grid_json,masks_json,material_color_support_json)
-- The database requires every print area to fit its template surface, so the surface grows with the area.
select z.new_id,v.view_id,v.base_asset_id,v.surface_grid_json||coalesce((select jsonb_build_object(
    'width_mm',greatest((v.surface_grid_json->>'width_mm')::numeric,max(a.origin_x_mm+a.width_mm)),
    'height_mm',greatest((v.surface_grid_json->>'height_mm')::numeric,max(a.origin_y_mm+a.height_mm)))
  from app_private.print_areas a where a.product_version_id=z.new_id and a.side=v.view_id having count(*)>0),'{}'),v.masks_json,v.material_color_support_json
from zone_plan z join app_private.product_mockup_templates v on v.product_version_id=z.old_id;

insert into app_private.size_charts (product_version_id,audience,unit,measurements_json,tolerance)
select z.new_id,v.audience,v.unit,v.measurements_json,v.tolerance
from zone_plan z join app_private.size_charts v on v.product_version_id=z.old_id;

insert into app_private.product_material_colors (product_version_id,material_profile_id,color_id)
select z.new_id,v.material_profile_id,v.color_id
from zone_plan z join app_private.product_material_colors v on v.product_version_id=z.old_id;

insert into app_private.product_english_copy(product_version_id,copy)
select z.new_id,v.copy from zone_plan z join app_private.product_english_copy v on v.product_version_id=z.old_id;

insert into app_private.print_shapes(product_version_id,side,mode,label,points,display_order)
select z.new_id,s.value->>'side',s.value->>'mode',s.value->>'label',s.value->'points',
  row_number() over(partition by z.new_id,s.value->>'side' order by s.ordinality)-1
from zone_plan z cross join lateral jsonb_array_elements(z.shapes) with ordinality s(value,ordinality);

-- Two photos were calibrated off the garment; they take the frame of the identical Navy shot.
update app_private.product_variant_images set print_frame='{"origin":[0.3394,0.2487],"u":[0.3255,0],"v":[0,0.434]}' where asset_id='e42f239d-2d24-4058-9e0e-e5843a1cca9a';
update app_private.product_variant_images set print_frame='{"origin":[0.3424,0.2321],"u":[0.317,0],"v":[0,0.4226]}' where asset_id='0c9d096d-e73c-4526-9219-75750c623308';

-- The vest photos measured about 730 mm across a garment that is about 570 mm wide in its size chart, so a print could be
-- larger than the vest. Scale their frames by 1.28 around the top centre (the outlines above use the corrected scale).
create temp table vest_frames on commit drop as
select asset_id,print_frame as f from app_private.product_variant_images vi join app_private.products p using(product_id) where p.sku='WL-PPE-VEST' and print_frame is not null
union select asset_id,print_frame from app_private.subcategory_model_images where subcategory_code='ppe_vest' and print_frame is not null;
update vest_frames set f=jsonb_build_object(
  'origin',jsonb_build_array(round((f#>>'{origin,0}')::numeric-(f#>>'{u,0}')::numeric*.14,4),(f#>>'{origin,1}')::numeric),
  'u',jsonb_build_array(round((f#>>'{u,0}')::numeric*1.28,4),0),'v',jsonb_build_array(0,round((f#>>'{v,1}')::numeric*1.28,4)));
update app_private.product_variant_images t set print_frame=x.f from vest_frames x where t.asset_id=x.asset_id;
update app_private.subcategory_model_images t set print_frame=x.f from vest_frames x where t.asset_id=x.asset_id and t.subcategory_code='ppe_vest';

update app_private.products p set current_version=z.current_version+1
from zone_plan z where p.product_id=z.product_id and p.current_version=z.current_version;

set constraints all immediate;
