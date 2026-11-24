-- S15: Published products show a size chart. Synthetic demo measurements per sub-category (unisex, cm); Dony confirms with a sample.
insert into app_private.size_charts(product_version_id,audience,unit,measurements_json,tolerance)
select v.product_version_id,'unisex','cm',c.m::jsonb,'±1 cm (dữ liệu demo)'
from app_private.products p
join app_private.product_versions v on v.product_id=p.product_id and v.version=p.current_version
join (values
 ('tee_crew_short','[{"Size":"S","Chest":96,"Length":66},{"Size":"M","Chest":100,"Length":68},{"Size":"L","Chest":104,"Length":70},{"Size":"XL","Chest":108,"Length":72}]'),
 ('polo','[{"Size":"S","Chest":98,"Length":66},{"Size":"M","Chest":102,"Length":68},{"Size":"L","Chest":106,"Length":70},{"Size":"XL","Chest":110,"Length":72}]'),
 ('polo_band','[{"Size":"S","Chest":98,"Length":66},{"Size":"M","Chest":102,"Length":68},{"Size":"L","Chest":106,"Length":70},{"Size":"XL","Chest":110,"Length":72}]'),
 ('sport_top','[{"Size":"S","Chest":96,"Length":65},{"Size":"M","Chest":100,"Length":67},{"Size":"L","Chest":104,"Length":69},{"Size":"XL","Chest":108,"Length":71}]'),
 ('shirt_office','[{"Size":"S","Chest":100,"Length":72,"Sleeve":58},{"Size":"M","Chest":104,"Length":74,"Sleeve":59},{"Size":"L","Chest":108,"Length":76,"Sleeve":60},{"Size":"XL","Chest":112,"Length":78,"Sleeve":61}]'),
 ('shirt_short','[{"Size":"S","Chest":100,"Length":70,"Sleeve":22},{"Size":"M","Chest":104,"Length":72,"Sleeve":23},{"Size":"L","Chest":108,"Length":74,"Sleeve":24},{"Size":"XL","Chest":112,"Length":76,"Sleeve":25}]'),
 ('jacket_single','[{"Size":"S","Chest":108,"Length":68,"Sleeve":60},{"Size":"M","Chest":112,"Length":70,"Sleeve":61},{"Size":"L","Chest":116,"Length":72,"Sleeve":62},{"Size":"XL","Chest":120,"Length":74,"Sleeve":63}]'),
 ('jacket_windbreaker','[{"Size":"S","Chest":108,"Length":68,"Sleeve":60},{"Size":"M","Chest":112,"Length":70,"Sleeve":61},{"Size":"L","Chest":116,"Length":72,"Sleeve":62},{"Size":"XL","Chest":120,"Length":74,"Sleeve":63}]'),
 ('ppe_top','[{"Size":"S","Chest":108,"Length":70,"Sleeve":58},{"Size":"M","Chest":112,"Length":72,"Sleeve":59},{"Size":"L","Chest":116,"Length":74,"Sleeve":60},{"Size":"XL","Chest":120,"Length":76,"Sleeve":61}]'),
 ('ppe_vest','[{"Size":"S","Chest":110,"Length":62},{"Size":"M","Chest":114,"Length":64},{"Size":"L","Chest":118,"Length":66},{"Size":"XL","Chest":122,"Length":68}]'),
 ('apron','[{"Size":"Free size","Width":70,"Length":85}]'),
 ('cap_baseball','[{"Size":"Free size","Circumference":"56–60 (adjustable)"}]')
) c(code,m) on c.code=v.subcategory_code
where p.status='Published'
  and not exists (select 1 from app_private.size_charts s where s.product_version_id=v.product_version_id);
