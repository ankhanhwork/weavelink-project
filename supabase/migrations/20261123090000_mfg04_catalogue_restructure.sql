-- MFG-04 section 5.6 (owner decision 2026-11-23): category tree, industries, compare groups, Dony reference
-- pricing, material library, colours per material and print rules by fabric composition.
-- Existing product snapshots stay immutable (BR-006): every restructured product gets a new version (v+1) whose
-- id is md5('mfg04-5.6:'||old_version_id)::uuid, so dependent code can reference it deterministically.
-- Values marked needs_confirmation are synthetic classroom data awaiting Dony confirmation.

-- 1. Taxonomy ---------------------------------------------------------------------------------------------------
create table app_private.compare_groups (
  code text primary key check(code ~ '^[a-z][a-z0-9_]{1,39}$'),
  name_vi text not null, name_en text not null, criteria text[] not null, sort_order integer not null
);
create table app_private.catalog_categories (
  code text primary key check(code ~ '^[a-z][a-z0-9_]{1,39}$'),
  parent_code text references app_private.catalog_categories(code),
  name_vi text not null, name_en text not null, sort_order integer not null,
  compare_group text references app_private.compare_groups(code),
  price_key text check(price_key in ('tee','shirt','jacket','ppe_top','ppe_set','trousers','headwear')),
  check((parent_code is null)=(compare_group is null))
);
create table app_private.industries (
  code text primary key check(code ~ '^[a-z][a-z0-9_]{1,39}$'), name_vi text not null, name_en text not null, sort_order integer not null
);
create table app_private.product_industries (
  product_id uuid not null references app_private.products(product_id),
  industry_code text not null references app_private.industries(code),
  primary key(product_id,industry_code)
);

insert into app_private.compare_groups(code,name_vi,name_en,criteria,sort_order) values
 ('uniform_top','Áo đồng phục','Uniform tops','{price_tiers,breathability,wash_durability,wrinkle_resistance,print_methods,moq}',1),
 ('jacket','Áo khoác','Jackets','{price_tiers,wind_water_resistance,abrasion_resistance,shape_retention,print_methods,moq}',2),
 ('ppe_top','Áo & gile bảo hộ','Protective tops & vests','{price_tiers,abrasion_resistance,wash_durability,reflective,pockets,print_methods}',3),
 ('ppe_trousers','Quần bảo hộ','Protective trousers','{price_tiers,abrasion_resistance,wash_durability,stretch,pockets}',4),
 ('ppe_set','Bộ bảo hộ','Protective sets','{price_tiers,abrasion_resistance,wash_durability,reflective}',5),
 ('sportswear','Đồ thể thao','Sportswear','{price_tiers,breathability,stretch,wash_durability}',6),
 ('headwear','Mũ nón','Headwear','{price_tiers,breathability,print_methods,moq}',7),
 ('apron','Tạp dề','Aprons','{price_tiers,stain_resistance,abrasion_resistance,pockets,print_methods}',8);

insert into app_private.catalog_categories(code,parent_code,name_vi,name_en,sort_order,compare_group,price_key) values
 ('cat01',null,'Áo thun & Polo','T-shirts & Polos',1,null,null),
 ('cat02',null,'Áo sơ mi','Shirts',2,null,null),
 ('cat03',null,'Áo khoác','Jackets',3,null,null),
 ('cat06',null,'Đồng phục bảo hộ','Protective workwear',4,null,null),
 ('cat07',null,'Đồng phục thể thao','Sportswear',5,null,null),
 ('cat08',null,'Mũ nón & Phụ kiện','Headwear & accessories',6,null,null);
insert into app_private.catalog_categories(code,parent_code,name_vi,name_en,sort_order,compare_group,price_key) values
 ('tee_crew_short','cat01','Áo thun cổ tròn ngắn tay','Crew-neck T-shirt, short sleeve',1,'uniform_top','tee'),
 ('tee_crew_long','cat01','Áo thun cổ tròn dài tay','Crew-neck T-shirt, long sleeve',2,'uniform_top','tee'),
 ('tee_vneck','cat01','Áo thun cổ tim','V-neck T-shirt',3,'uniform_top','tee'),
 ('polo','cat01','Áo polo','Polo shirt',4,'uniform_top','tee'),
 ('polo_band','cat01','Polo cổ trụ','Band-collar polo',5,'uniform_top','tee'),
 ('polo_contrast','cat01','Polo phối màu','Contrast polo',6,'uniform_top','tee'),
 ('tee_mandarin','cat01','Áo thun cổ tàu','Mandarin-collar T-shirt',7,'uniform_top','tee'),
 ('tee_tank','cat01','Áo thun ba lỗ','Tank top',8,'uniform_top','tee'),
 ('tee_event','cat01','Áo thun sự kiện / team building','Event T-shirt',9,'uniform_top','tee'),
 ('shirt_short','cat02','Sơ mi ngắn tay','Short-sleeve shirt',1,'uniform_top','shirt'),
 ('shirt_long','cat02','Sơ mi dài tay','Long-sleeve shirt',2,'uniform_top','shirt'),
 ('shirt_office','cat02','Sơ mi công sở','Office shirt',3,'uniform_top','shirt'),
 ('shirt_contrast','cat02','Sơ mi phối màu / phối vải','Contrast shirt',4,'uniform_top','shirt'),
 ('jacket_single','cat03','Áo khoác một lớp','Single-layer jacket',1,'jacket','jacket'),
 ('jacket_double','cat03','Áo khoác hai lớp','Double-layer jacket',2,'jacket','jacket'),
 ('jacket_padded','cat03','Áo khoác chần gòn','Padded jacket',3,'jacket','jacket'),
 ('jacket_windbreaker','cat03','Áo gió / vải dù','Windbreaker',4,'jacket','jacket'),
 ('jacket_protective','cat03','Áo khoác bảo hộ','Protective jacket',5,'jacket','jacket'),
 ('ppe_top','cat06','Áo bảo hộ','Protective top',1,'ppe_top','ppe_top'),
 ('ppe_vest','cat06','Gile phản quang','Reflective vest',2,'ppe_top','ppe_top'),
 ('ppe_trousers','cat06','Quần bảo hộ','Protective trousers',3,'ppe_trousers','trousers'),
 ('ppe_set','cat06','Bộ quần áo bảo hộ','Protective set',4,'ppe_set','ppe_set'),
 ('ppe_coverall','cat06','Đồ bảo hộ liền thân','Coverall',5,'ppe_set','ppe_set'),
 ('sport_top','cat07','Áo thể thao','Sports top',1,'uniform_top',null),
 ('sport_trousers','cat07','Quần thể thao','Sports trousers',2,'sportswear',null),
 ('sport_set','cat07','Bộ thể thao','Sports set',3,'sportswear',null),
 ('sport_gym','cat07','Trang phục gym / aerobic','Gym wear',4,'sportswear',null),
 ('cap_baseball','cat08','Nón lưỡi trai','Baseball cap',1,'headwear','headwear'),
 ('cap_bucket','cat08','Nón tai bèo / bucket','Bucket hat',2,'headwear','headwear'),
 ('cap_visor','cat08','Nón nửa đầu','Visor',3,'headwear','headwear'),
 ('cap_mesh','cat08','Nón phối lưới','Mesh cap',4,'headwear','headwear'),
 ('apron','cat08','Tạp dề','Apron',5,'apron',null);

insert into app_private.industries(code,name_vi,name_en,sort_order) values
 ('company','Đồng phục công ty','Company',1),('office','Đồng phục công sở','Office',2),('bank','Đồng phục ngân hàng','Bank',3),
 ('school','Đồng phục học sinh','School',4),('spa','Đồng phục spa','Spa',5),('restaurant','Đồng phục nhà hàng','Restaurant',6),
 ('hotel','Đồng phục khách sạn','Hotel',7),('cafe','Đồng phục quán cafe','Cafe',8),('team_building','Đồng phục team building','Team building',9),
 ('worker','Đồng phục công nhân','Factory worker',10),('security','Đồng phục bảo vệ','Security',11);

-- 2. Product attributes (new versions only) -------------------------------------------------------------------
alter table app_private.product_versions
  add column subcategory_code text references app_private.catalog_categories(code),
  add column audience text check(audience is null or audience in ('unisex','male','female')),
  add column collar_style text check(collar_style is null or char_length(collar_style) between 1 and 60),
  add column sleeve_style text check(sleeve_style is null or char_length(sleeve_style) between 1 and 60);

create table app_private.size_charts (
  product_version_id uuid primary key references app_private.product_versions(product_version_id),
  audience text not null check(audience in ('unisex','male','female')),
  unit text not null default 'cm' check(unit in ('cm','inch')),
  measurements_json jsonb not null check(jsonb_typeof(measurements_json)='array'),
  tolerance text
);

-- 3. Material library -----------------------------------------------------------------------------------------
alter table app_private.material_profiles
  add column material_code text unique check(material_code is null or material_code ~ '^[A-Z0-9][A-Z0-9-]{1,23}$'),
  add column family text, add column cotton_pct smallint check(cotton_pct between 0 and 100),
  add column polyester_pct smallint check(polyester_pct between 0 and 100), add column other_composition text,
  add column weave text, add column gsm smallint check(gsm between 60 and 600),
  add column price_grade text check(price_grade in ('basic','standard','premium')),
  add column score_breathability smallint check(score_breathability between 1 and 5),
  add column score_wash_durability smallint check(score_wash_durability between 1 and 5),
  add column score_wrinkle_resistance smallint check(score_wrinkle_resistance between 1 and 5),
  add column score_abrasion_resistance smallint check(score_abrasion_resistance between 1 and 5),
  add column score_stretch smallint check(score_stretch between 1 and 5),
  add column score_shape_retention smallint check(score_shape_retention between 1 and 5),
  add column product_lines text[] not null default '{}',
  add column swatch_asset_id uuid references app_private.assets(asset_id),
  add column status text not null default 'needs_confirmation' check(status in ('active','needs_confirmation','inactive')),
  add constraint material_profiles_composition check(coalesce(cotton_pct,0)+coalesce(polyester_pct,0)<=100);

update app_private.material_profiles set material_code='COT-100',family='Cotton',cotton_pct=100,polyester_pct=0,weave='Dệt kim',gsm=200,price_grade='premium',
  score_breathability=5,score_wash_durability=3,score_wrinkle_resistance=2,score_abrasion_resistance=3,score_stretch=3,score_shape_retention=3,
  product_lines='{tee,polo,shirt,jacket}',status='active',
  pros_json='["Thấm hút mồ hôi tốt","Mềm, mát khi mặc","In DTG lên màu đẹp"]',cons_json='["Dễ nhăn","Có thể co rút nhẹ sau giặt"]',
  suited_occupations_json='["văn phòng","nhà hàng","cafe","sự kiện"]',suited_seasons_json='["nóng","quanh năm"]'
 where material_label='100% cotton';
update app_private.material_profiles set material_code='CVC-6535',family='CVC',cotton_pct=65,polyester_pct=35,weave='Dệt kim',gsm=210,price_grade='standard',
  score_breathability=4,score_wash_durability=4,score_wrinkle_resistance=3,score_abrasion_resistance=3,score_stretch=3,score_shape_retention=4,
  product_lines='{tee,polo,shirt,jacket,ppe}',status='active',
  pros_json='["Cân bằng giữa thoáng mát và bền form","Ít co rút hơn cotton"]',cons_json='["Thấm hút kém hơn cotton 100%"]',
  suited_occupations_json='["văn phòng","nhà hàng","công ty","team building"]',suited_seasons_json='["quanh năm"]'
 where material_label='65/35 cotton-polyester';
update app_private.material_profiles set material_code='POLY-WR',family='Polyester',cotton_pct=0,polyester_pct=100,weave='Dệt kim',gsm=180,price_grade='basic',
  score_breathability=2,score_wash_durability=5,score_wrinkle_resistance=5,score_abrasion_resistance=4,score_stretch=3,score_shape_retention=5,
  product_lines='{tee,polo,shirt,jacket}',status='active',
  pros_json='["Chống nhăn, giữ form","Bền màu, mau khô","In chuyển nhiệt được trên nền sáng"]',cons_json='["Kém thoáng khí trong môi trường nóng"]',
  suited_occupations_json='["sự kiện","team building","công ty"]',suited_seasons_json='["mát","quanh năm"]'
 where material_label='Polyester chống nhăn';
update app_private.material_profiles set material_code='KAKI-BH',family='Kaki',cotton_pct=35,polyester_pct=65,weave='Dệt thoi',gsm=240,price_grade='basic',
  score_breathability=3,score_wash_durability=5,score_wrinkle_resistance=4,score_abrasion_resistance=5,score_stretch=2,score_shape_retention=5,
  product_lines='{ppe,jacket}',status='active',
  pros_json='["Chống mài mòn tốt","Bền khi giặt công nghiệp"]',cons_json='["Dày, kém co giãn"]',
  suited_occupations_json='["công nhân","kỹ thuật","bảo vệ"]',suited_seasons_json='["quanh năm"]'
 where material_label='Vải kaki bảo hộ';
-- Reflective tape becomes a protective-wear option (MFG-04 5.6.3); the profile stays for history only.
update app_private.material_profiles set material_code='REFLECT',family='Phản quang',price_grade=null,status='inactive' where material_label='Vải phản quang';

insert into app_private.material_profiles(material_label,material_code,family,cotton_pct,polyester_pct,weave,price_grade,product_lines,status) values
 ('Thun trơn','THUN-TRON','Thun',null,null,'Dệt kim','basic','{tee}','needs_confirmation'),
 ('Vải mè','THUN-ME','Thun',null,null,'Dệt kim','basic','{tee,sport}','needs_confirmation'),
 ('Vải cá mập (sharkskin)','CA-MAP','Thun',null,null,'Dệt kim','standard','{tee}','needs_confirmation'),
 ('Rayon','RAYON','Rayon',0,0,'Dệt kim','standard','{tee}','needs_confirmation'),
 ('Cá sấu cotton','CS-COTTON','Cá sấu',100,0,'Pique','premium','{tee,polo}','needs_confirmation'),
 ('Cá sấu CVC','CS-CVC','Cá sấu',65,35,'Pique','standard','{polo}','needs_confirmation'),
 ('Cá sấu Lacoste USA','CS-LACOSTE','Cá sấu',null,null,'Pique','premium','{polo}','needs_confirmation'),
 ('Cotton piquecool','PIQUECOOL','Cá sấu',null,null,'Pique','premium','{polo}','needs_confirmation'),
 ('Aircool','AIRCOOL','Polyester',null,null,'Dệt kim','standard','{polo,sport}','needs_confirmation'),
 ('Vải tổng hợp (poly)','POLY-BASIC','Polyester',0,100,'Dệt kim','basic','{polo,ppe}','needs_confirmation'),
 ('Vải thô','THO','Thô',null,null,'Dệt thoi','basic','{shirt}','needs_confirmation'),
 ('Kaki sơ mi','KAKI-SM','Kaki',null,null,'Dệt thoi','basic','{shirt}','needs_confirmation'),
 ('Poplin','POPLIN','Poplin',null,null,'Dệt thoi','standard','{shirt}','needs_confirmation'),
 ('Dobby','DOBBY','Dobby',null,null,'Dệt thoi','standard','{shirt}','needs_confirmation'),
 ('Kate','KATE','Kate',null,null,'Dệt thoi','standard','{shirt}','needs_confirmation'),
 ('Linen','LINEN','Linen',0,0,'Dệt thoi','premium','{shirt}','needs_confirmation'),
 ('Bamboo','BAMBOO','Bamboo',0,0,'Dệt thoi','premium','{shirt}','needs_confirmation'),
 ('Modal','MODAL','Modal',0,0,'Dệt thoi','premium','{shirt}','needs_confirmation'),
 ('Polyester áo khoác','POLY-JK','Polyester',0,100,'Dệt thoi','basic','{jacket}','needs_confirmation'),
 ('Vải dù','DU','Dù',0,100,'Dệt thoi','basic','{jacket}','needs_confirmation'),
 ('Vải micro','MICRO','Polyester',null,null,'Dệt thoi','basic','{jacket}','needs_confirmation'),
 ('Vải dù caro','DU-CARO','Dù',0,100,'Dệt thoi','standard','{jacket}','needs_confirmation'),
 ('Kaki 65/35','KAKI-6535','Kaki',35,65,'Dệt thoi','standard','{jacket,ppe}','needs_confirmation'),
 ('Tricot','TRICOT','Polyester',null,null,'Dệt kim','standard','{jacket}','needs_confirmation'),
 ('Vải nỉ','NI','Nỉ',null,null,'Dệt kim','premium','{jacket}','needs_confirmation'),
 ('Kaki si','KAKI-SI','Kaki',null,null,'Dệt thoi','basic','{ppe}','needs_confirmation'),
 ('Vải xi','XI','Kaki',null,null,'Dệt thoi','basic','{ppe}','needs_confirmation'),
 ('Kaki Liên Doanh','KAKI-LD','Kaki',null,null,'Dệt thoi','standard','{ppe}','needs_confirmation'),
 ('Kaki thun','KAKI-THUN','Kaki',null,null,'Dệt thoi','standard','{ppe}','needs_confirmation'),
 ('Kate Oxford','KATE-OX','Kate',null,null,'Dệt thoi','standard','{ppe}','needs_confirmation'),
 ('Vải jean','JEAN','Jean',null,null,'Dệt thoi','standard','{ppe}','needs_confirmation'),
 ('Kaki Thành Công','KAKI-TC','Kaki',null,null,'Dệt thoi','premium','{ppe}','needs_confirmation'),
 ('Kaki cotton','KAKI-COT','Kaki',100,0,'Dệt thoi','premium','{ppe}','needs_confirmation'),
 ('Pangrim Hàn Quốc','PANGRIM','Pangrim',null,null,'Dệt thoi','premium','{ppe}','needs_confirmation');

-- 4. Colours per material -------------------------------------------------------------------------------------
create table app_private.fabric_colors (
  color_id uuid primary key default gen_random_uuid(),
  material_profile_id uuid not null references app_private.material_profiles(material_profile_id),
  name text not null check(char_length(name) between 1 and 40),
  internal_code text not null, supplier_code text,
  hex text not null check(hex ~ '^#[0-9A-F]{6}$'),
  color_group text not null check(color_group in ('neutral','blue','red','yellow_orange','green','purple','pink','pastel','neon')),
  is_light boolean not null,
  status text not null default 'needs_confirmation' check(status in ('active','inactive','seasonal','needs_confirmation')),
  unique(material_profile_id,name), unique(material_profile_id,internal_code)
);
create table app_private.product_material_colors (
  product_version_id uuid not null references app_private.product_versions(product_version_id),
  material_profile_id uuid not null references app_private.material_profiles(material_profile_id),
  color_id uuid not null references app_private.fabric_colors(color_id),
  primary key(product_version_id,material_profile_id,color_id)
);
insert into app_private.fabric_colors(material_profile_id,name,internal_code,hex,color_group,is_light,status)
select m.material_profile_id,c.name,m.material_code||'-'||c.code,c.hex,c.grp,c.light,'needs_confirmation'
from app_private.material_profiles m join (values
 ('COT-100','White','WHT','#FFFFFF','neutral',true),('COT-100','Black','BLK','#1C1C1C','neutral',false),('COT-100','Navy','NVY','#263442','blue',false),
 ('COT-100','Grey','GRY','#A3A8AF','neutral',true),('COT-100','Burgundy','BUR','#7A1F2B','red',false),
 ('CVC-6535','White','WHT','#FFFFFF','neutral',true),('CVC-6535','Black','BLK','#1C1C1C','neutral',false),('CVC-6535','Navy','NVY','#263442','blue',false),
 ('CVC-6535','Royal blue','RBL','#2453A6','blue',false),('CVC-6535','Grey','GRY','#A3A8AF','neutral',true),
 ('POLY-WR','White','WHT','#FFFFFF','neutral',true),('POLY-WR','Black','BLK','#1C1C1C','neutral',false),('POLY-WR','Navy','NVY','#263442','blue',false),
 ('POLY-WR','Yellow','YLW','#F2C230','yellow_orange',true),('POLY-WR','Orange','ORG','#EB6E1F','yellow_orange',true),('POLY-WR','Green','GRN','#2E8B57','green',false),
 ('KAKI-BH','White','WHT','#F4F4F0','neutral',true),('KAKI-BH','Black','BLK','#1C1C1C','neutral',false),('KAKI-BH','Navy','NVY','#22344F','blue',false),
 ('KAKI-BH','Khaki grey','KGR','#6E7378','neutral',false),('KAKI-BH','Orange','ORG','#E0621B','yellow_orange',true)
) c(material,name,code,hex,grp,light) on c.material=m.material_code
on conflict do nothing;

-- 5. Print rules ------------------------------------------------------------------------------------------------
alter table app_private.print_methods
  add column code text unique check(code is null or code ~ '^[a-z][a-z0-9_]{1,23}$'),
  add column min_cotton_pct smallint check(min_cotton_pct between 0 and 100),
  add column min_polyester_pct smallint check(min_polyester_pct between 0 and 100),
  add column light_only boolean not null default false,
  add column max_colors smallint check(max_colors>0),
  add column gradient_support boolean not null default false,
  add column recommended_min_qty integer check(recommended_min_qty>0),
  add column recommended_max_qty integer check(recommended_max_qty is null or recommended_max_qty>=recommended_min_qty);
update app_private.print_methods set code='dtg',min_cotton_pct=80,max_colors=null,gradient_support=true,recommended_min_qty=1,notes='In DTG: cotton từ khoảng 80%, không giới hạn màu, in được chuyển màu (dony.vn).' where name='Direct print';
update app_private.print_methods set code='embroidery',max_colors=15,gradient_support=false,recommended_min_qty=10,notes='Thêu máy: tối đa 12–15 màu chỉ, từ khoảng 10–20 áo (dony.vn).' where name='Embroidery';
insert into app_private.print_methods(name,code,multicolor_support,fine_detail_support,min_cotton_pct,min_polyester_pct,light_only,max_colors,gradient_support,recommended_min_qty,recommended_max_qty,notes) values
 ('Screen print','screen_print',true,false,null,null,false,4,false,50,null,'In lụa: 1–4 màu phẳng, từ khoảng 50–100 áo (dony.vn).'),
 ('Heat-transfer vinyl','vinyl',false,false,null,null,false,2,false,1,50,'In decal ép nhiệt: 1–2 màu, khoảng 1–50 áo (dony.vn).'),
 ('Sublimation','sublimation',true,true,null,65,true,null,true,1,null,'In chuyển nhiệt: polyester từ 65%, nền sáng, không giới hạn màu (dony.vn).')
on conflict (name) do nothing;
create table app_private.material_print_overrides (
  material_profile_id uuid not null references app_private.material_profiles(material_profile_id),
  print_method_id uuid not null references app_private.print_methods(print_method_id),
  allowed boolean not null, reason text not null check(char_length(reason) between 1 and 300),
  primary key(material_profile_id,print_method_id)
);

-- One product may offer the same side through several methods; each (side, method) pair keeps its own surcharge.
do $u$
declare c text;
begin
  select conname into c from pg_constraint where conrelid='app_private.product_options'::regclass and contype='u'
   and pg_get_constraintdef(oid) like '%(product_version_id, option_type, option_value)%';
  if c is not null then execute format('alter table app_private.product_options drop constraint %I',c); end if;
  select conname into c from pg_constraint where conrelid='app_private.product_options'::regclass and contype='c' and pg_get_constraintdef(oid) like '%option_type%';
  if c is not null then execute format('alter table app_private.product_options drop constraint %I',c); end if;
end $u$;
alter table app_private.product_options
  add constraint product_options_type check(option_type in ('Material','PrintMethod','PrintSide','Addon')),
  add constraint product_options_unique unique nulls not distinct (product_version_id,option_type,option_value,print_method_id);

-- 6. New product versions -----------------------------------------------------------------------------------
set local weavelink.catalog_bootstrap = 'on';
create temp table _price(price_key text, quantity_from integer, quantity_to integer, unit_price_vnd bigint) on commit drop;
insert into _price values
 ('tee',1,99,100000),('tee',100,299,90000),('tee',300,499,65000),
 ('shirt',1,49,220000),('shirt',50,99,170000),('shirt',100,299,150000),('shirt',300,499,130000),
 ('jacket',1,99,190000),('jacket',100,299,170000),('jacket',300,499,150000),
 ('ppe_top',1,99,170000),('ppe_top',100,299,155000),('ppe_top',300,499,145000),
 ('ppe_set',1,99,290000),('ppe_set',100,299,260000),('ppe_set',300,499,240000),
 ('trousers',1,99,140000),('trousers',100,299,130000),('trousers',300,499,110000),
 ('headwear',1,799,25000),('headwear',800,999,20000);
create temp table _rule(price_key text primary key, moq integer, max_units integer, standard_vnd bigint, premium_vnd bigint) on commit drop;
insert into _rule values ('tee',50,499,15000,30000),('shirt',30,499,30000,60000),('jacket',50,499,25000,50000),
 ('ppe_top',50,499,30000,60000),('ppe_set',50,499,50000,100000),('trousers',50,499,65000,130000),('headwear',500,999,10000,20000);

create temp table _plan on commit drop as
select v.*, p.status, md5('mfg04-5.6:'||v.product_version_id)::uuid as new_version_id,
  case
    when v.category='Thun' and v.sub_type='Cổ tim' then 'tee_vneck'
    when v.category='Thun' and v.sub_type ilike '%tay dài%' then 'tee_crew_long'
    when v.category='Thun' then 'tee_crew_short'
    when v.category='Polo' and v.sub_type='Cổ trụ' then 'polo_band'
    when v.category='Polo' then 'polo'
    when v.category='Sơ mi' and v.name ilike 'Sơ mi công sở%' then 'shirt_office'
    when v.category='Sơ mi' and v.sub_type='Tay ngắn' then 'shirt_short'
    when v.category='Sơ mi' then 'shirt_long'
    when v.category='Khoác' then 'jacket_single'
    when v.category='Bảo hộ' and (v.sub_type='Quần dài' or v.name ilike 'Quần%') then 'ppe_trousers'
    when v.category='Bảo hộ' and v.sub_type='Phản quang' then 'ppe_vest'
    when v.category='Bảo hộ' then 'ppe_top'
  end as subcategory
from app_private.products p join app_private.product_versions v on v.product_id=p.product_id and v.version=p.current_version
where p.status<>'Archived';
delete from _plan where subcategory is null;
alter table _plan add column price_key text;
update _plan x set price_key=c.price_key from app_private.catalog_categories c where c.code=x.subcategory;

insert into app_private.product_versions(product_version_id,product_id,version,name,description,category,branch,sub_type,base_unit_price_vnd,min_order_quantity,max_units_per_order,keywords,
  merge_enabled,small_order_max_quantity,production_type_key,subcategory_code,audience,collar_style,sleeve_style)
select x.new_version_id,x.product_id,x.version+1,x.name,x.description,x.category,x.branch,x.sub_type,
  (select min(unit_price_vnd) filter(where quantity_from=1) from _price where price_key=x.price_key),r.moq,r.max_units,x.keywords,
  x.merge_enabled and x.small_order_max_quantity is not null,
  case when x.small_order_max_quantity is null then null else least(greatest(x.small_order_max_quantity,r.moq),r.max_units) end,x.production_type_key,
  x.subcategory,'unisex',
  case when x.subcategory in ('tee_crew_short','tee_crew_long') then 'Cổ tròn' when x.subcategory='tee_vneck' then 'Cổ tim'
       when x.subcategory='polo' then 'Cổ bẻ' when x.subcategory='polo_band' then 'Cổ trụ'
       when x.subcategory like 'shirt%' then case when x.sub_type='Cổ tàu' then 'Cổ tàu' else 'Cổ đức' end end,
  case when x.sub_type ilike '%lỡ%' then 'Tay lỡ' when x.sub_type ilike '%dài%' or x.subcategory in ('tee_crew_long','shirt_long','shirt_office','jacket_single','ppe_top') then 'Tay dài'
       when x.subcategory in ('tee_crew_short','tee_vneck','polo','polo_band','shirt_short') then 'Tay ngắn' end
from _plan x join _rule r using(price_key);

insert into app_private.volume_pricing_tiers(product_version_id,quantity_from,quantity_to,unit_price_vnd)
select x.new_version_id,p.quantity_from,p.quantity_to,p.unit_price_vnd from _plan x join _price p using(price_key);
insert into app_private.product_sizes(product_version_id,size_label,display_order)
select x.new_version_id,s.size_label,s.display_order from _plan x join app_private.product_sizes s on s.product_version_id=x.product_version_id;
insert into app_private.print_areas(product_version_id,size_label,side,width_mm,height_mm,origin_x_mm,origin_y_mm)
select x.new_version_id,a.size_label,a.side,a.width_mm,a.height_mm,a.origin_x_mm,a.origin_y_mm from _plan x join app_private.print_areas a on a.product_version_id=x.product_version_id;
insert into app_private.product_images(product_version_id,asset_id,display_order)
select x.new_version_id,i.asset_id,i.display_order from _plan x join app_private.product_images i on i.product_version_id=x.product_version_id;
insert into app_private.product_mockup_templates(product_version_id,view_id,base_asset_id,surface_grid_json,masks_json,material_color_support_json)
select x.new_version_id,t.view_id,t.base_asset_id,t.surface_grid_json,t.masks_json,t.material_color_support_json from _plan x join app_private.product_mockup_templates t on t.product_version_id=x.product_version_id;

-- Materials: regrade surcharges; reflective tape leaves the material list (kaki replaces it when it was the only fabric).
insert into app_private.product_materials(product_version_id,material_profile_id,material_label_snapshot,option_surcharge_vnd)
select x.new_version_id,m.material_profile_id,m.material_label,
  case m.price_grade when 'premium' then r.premium_vnd when 'standard' then r.standard_vnd else 0 end
from _plan x join _rule r using(price_key)
join app_private.product_materials pm on pm.product_version_id=x.product_version_id
join app_private.material_profiles m on m.material_profile_id=pm.material_profile_id and m.status<>'inactive';
insert into app_private.product_materials(product_version_id,material_profile_id,material_label_snapshot,option_surcharge_vnd)
select x.new_version_id,m.material_profile_id,m.material_label,0 from _plan x cross join app_private.material_profiles m
where m.material_code='KAKI-BH' and not exists(select 1 from app_private.product_materials pm where pm.product_version_id=x.new_version_id);

-- Colours: keep every colour the product offered (saved designs stay valid) and add the material's own extras.
insert into app_private.product_material_colors(product_version_id,material_profile_id,color_id)
select distinct pm.product_version_id,pm.material_profile_id,c.color_id
from app_private.product_materials pm join _plan x on x.new_version_id=pm.product_version_id
join app_private.fabric_colors c on c.material_profile_id=pm.material_profile_id
where exists(select 1 from app_private.product_colors pc where pc.product_version_id=x.product_version_id and pc.color_label=c.name)
   or (c.name not in ('White','Black','Navy') and abs(hashtext(x.product_id::text||c.name))%2=0);
insert into app_private.product_colors(product_version_id,color_label,display_order)
select y.product_version_id,y.name,row_number() over(partition by y.product_version_id order by y.ord,y.name)-1
from (select pmc.product_version_id,c.name,min(case c.name when 'White' then 0 when 'Navy' then 1 when 'Black' then 2 else 3 end) ord
  from app_private.product_material_colors pmc join app_private.fabric_colors c using(color_id)
  join _plan x on x.new_version_id=pmc.product_version_id group by pmc.product_version_id,c.name) y;

-- Options: copy existing ones; offer the extra Dony methods on the same sides at the existing surcharge (to be confirmed by Dony).
insert into app_private.product_options(product_version_id,option_type,option_value,print_method_id,option_surcharge_vnd)
select x.new_version_id,o.option_type,o.option_value,o.print_method_id,o.option_surcharge_vnd from _plan x join app_private.product_options o on o.product_version_id=x.product_version_id;
insert into app_private.product_options(product_version_id,option_type,option_value,print_method_id,option_surcharge_vnd)
select x.new_version_id,o.option_type,o.option_value,m.print_method_id,o.option_surcharge_vnd
from _plan x join app_private.product_options o on o.product_version_id=x.product_version_id and o.option_type='PrintSide'
join app_private.print_methods src on src.print_method_id=o.print_method_id and src.code='dtg'
join app_private.print_methods m on m.code in ('screen_print','vinyl','embroidery','sublimation')
on conflict do nothing;
insert into app_private.product_options(product_version_id,option_type,option_value,print_method_id,option_surcharge_vnd)
select distinct x.new_version_id,'Addon','Dải phản quang',null::uuid,0::bigint from _plan x
where x.subcategory in ('ppe_top','ppe_vest','ppe_set','ppe_coverall')
  and exists(select 1 from app_private.product_materials pm join app_private.material_profiles m using(material_profile_id)
             where pm.product_version_id=x.product_version_id and m.material_code='REFLECT');

-- Industries by sub-category (product-level, not versioned).
insert into app_private.product_industries(product_id,industry_code)
select distinct x.product_id,i.code from _plan x join (values
 ('tee_crew_short','company'),('tee_crew_short','team_building'),('tee_crew_short','school'),('tee_crew_short','cafe'),
 ('tee_crew_long','company'),('tee_crew_long','team_building'),('tee_vneck','company'),('tee_vneck','team_building'),('tee_vneck','spa'),
 ('polo','company'),('polo','office'),('polo','restaurant'),('polo','cafe'),('polo','hotel'),
 ('polo_band','company'),('polo_band','restaurant'),('polo_band','spa'),('polo_band','hotel'),
 ('shirt_office','office'),('shirt_office','bank'),('shirt_office','hotel'),('shirt_long','office'),('shirt_long','bank'),('shirt_long','hotel'),
 ('shirt_short','office'),('shirt_short','restaurant'),('shirt_short','cafe'),
 ('jacket_single','company'),('jacket_single','team_building'),('jacket_single','worker'),
 ('ppe_top','worker'),('ppe_top','security'),('ppe_vest','worker'),('ppe_vest','security'),('ppe_trousers','worker')
) i(sub,code) on i.sub=x.subcategory;

-- Point products at the new versions (guard requires exactly +1; status unchanged).
update app_private.products p set current_version=x.version+1 from _plan x where p.product_id=x.product_id;

-- 7. Access ---------------------------------------------------------------------------------------------------
do $grants$
declare t text; r text;
begin
  foreach t in array array['compare_groups','catalog_categories','industries','product_industries','fabric_colors',
    'product_material_colors','material_print_overrides','size_charts'] loop
    execute format('alter table app_private.%I enable row level security',t);
    execute format('revoke all on app_private.%I from public,anon,authenticated,service_role',t);
    foreach r in array array['weavelink_catalog','weavelink_catalog_writer','weavelink_design','weavelink_orders'] loop
      execute format('grant select on app_private.%I to %I',t,r);
      execute format('create policy %I on app_private.%I for select to %I using (true)',r||'_read_'||t,t,r);
    end loop;
  end loop;
end $grants$;
grant insert,delete on app_private.product_industries,app_private.product_material_colors,app_private.size_charts to weavelink_catalog_writer;
create policy writer_write_product_industries on app_private.product_industries for all to weavelink_catalog_writer using(true) with check(true);
create policy writer_write_product_material_colors on app_private.product_material_colors for all to weavelink_catalog_writer using(true) with check(true);
create policy writer_write_size_charts on app_private.size_charts for all to weavelink_catalog_writer using(true) with check(true);
-- The catalogue may read every material/method that is linked to a product or carries print rules.
create policy catalog_material_library on app_private.material_profiles for select to weavelink_catalog using(status<>'inactive');
create policy catalog_print_library on app_private.print_methods for select to weavelink_catalog using(code is not null);
grant select on app_private.material_profiles,app_private.print_methods,app_private.product_colors to weavelink_orders;
create policy order_material_profiles on app_private.material_profiles for select to weavelink_orders using(true);
create policy order_print_methods on app_private.print_methods for select to weavelink_orders using(true);
create policy order_catalog_product_colors on app_private.product_colors for select to weavelink_orders using(true);
