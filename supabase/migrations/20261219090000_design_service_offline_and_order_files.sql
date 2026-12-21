-- Owner decision 2026-12-19:
-- 1. Design service: Customer and Staff agree the design outside WeaveLink. Staff publish only the agreed final
--    design (front and back images plus the logo/print file); there is no in-app review round.
-- 2. An order keeps its own design files (front image, back image, logo, technical drawing), so later changes in
--    My designs never change an order.
-- Additive: no table or row is removed.

alter table app_private.design_requests drop constraint design_requests_requirements_check;
alter table app_private.design_requests add constraint design_requests_requirements_check
  check(requirements=btrim(requirements) and char_length(requirements) between 1 and 5000);

alter table app_private.design_requests add column preferred_contact_time text check(preferred_contact_time in ('Anytime','Morning','Afternoon','Evening'));
do $$
declare def text; patched text;
begin
  def := pg_get_functiondef('app_private.sales_lead_detail(text,uuid)'::regprocedure);
  patched := replace(def, $a$'company_name',r.company_name,$a$, $b$'company_name',r.company_name,'preferred_contact_time',r.preferred_contact_time,$b$);
  if patched = def then raise exception 'sales_lead_detail anchor not found'; end if;
  execute patched;
end $$;

alter table app_private.design_version_mockups add column back_asset_id uuid references app_private.assets(asset_id);
-- Anything else Dony adds to the final design (a technical drawing, for example); Dony decides what.
alter table app_private.design_version_mockups add column extra_asset_ids uuid[] not null default '{}';

create or replace function app_private.customer_can_read_dony_design_asset(p_asset_id uuid)
returns boolean language sql stable security definer set search_path='' as $$
  select exists(
    select 1 from app_private.design_versions v
    join app_private.designs d on d.design_id=v.design_id
    where d.customer_id=(select nullif(current_setting('app.design_customer',true),'')::uuid)
      and v.source in ('DonyDesign','DonyTechnicalAdjustment')
      and v.review_state in ('SharedForReview','Approved','Superseded')
      and (exists(select 1 from app_private.design_placements p where p.design_version_id=v.design_version_id and p.asset_id=p_asset_id)
        or exists(select 1 from app_private.design_version_mockups m where m.design_version_id=v.design_version_id and (p_asset_id in (m.asset_id,m.back_asset_id) or p_asset_id=any(m.extra_asset_ids))))
  );
$$;

do $$
declare def text; patched text;
begin
  def := pg_get_functiondef('app_private.staff_customer_design_read(text,uuid,uuid)'::regprocedure);
  patched := replace(def, $a$where v.design_id=d.design_id and m.asset_id=p_asset_id)$a$,
    $b$where v.design_id=d.design_id and (p_asset_id in (m.asset_id,m.back_asset_id) or p_asset_id=any(m.extra_asset_ids)))$b$);
  if patched = def then raise exception 'staff_customer_design_read asset anchor not found'; end if;
  def := patched;
  patched := replace(def, $a$'mockup_asset_id',$a$,
    $b$'extra_asset_ids',(select to_jsonb(m.extra_asset_ids) from app_private.design_version_mockups m where m.design_version_id=v.design_version_id),'back_asset_id',(select m.back_asset_id from app_private.design_version_mockups m where m.design_version_id=v.design_version_id),'mockup_asset_id',$b$);
  if patched = def then raise exception 'staff_customer_design_read version anchor not found'; end if;
  execute patched;
end $$;

-- Final files other than the garment images and the logo may be PDF (a technical drawing, for example).
do $$
declare def text; patched text;
begin
  def := pg_get_functiondef('app_private.register_staff_design_assets(text,jsonb)'::regprocedure);
  patched := replace(def, $a$when 'WebP' then 'webp'$a$, $b$when 'WebP' then 'webp' when 'PDF' then 'pdf'$b$);
  if patched = def then raise exception 'register_staff_design_assets anchor not found'; end if;
  execute patched;
end $$;
update storage.buckets set allowed_mime_types=array['image/png','image/jpeg','image/webp','application/pdf'] where id='design-images';

-- Publishes the agreed final design in one step. staff_design_workspace keeps every access, option and geometry rule.
create function app_private.staff_publish_final_design(p_token text,p_lead_id uuid,p_request_id uuid,p_expected_version bigint,
  p_front uuid,p_back uuid,p_logo uuid,p_side text,
  p_note text,p_key uuid,p_material text,p_color text,p_print_method uuid,p_extras uuid[])
returns jsonb language plpgsql security definer set search_path='' as $$
declare ident record; staff_id uuid; lead app_private.sales_consultations; req app_private.design_requests; d app_private.designs; v app_private.design_versions; out jsonb; event_id uuid; area record;
begin
  select * into ident from app_private.resolve_session(p_token,'Staff');
  if ident.user_id is null or ident.capability not in ('Sales','SalesAdmin') then raise exception 'AUTHENTICATION_REQUIRED' using errcode='28000'; end if;
  select staff_account_id into staff_id from app_private.staff_accounts where user_id=ident.user_id and status='Active' and roles && array['Sales','SalesAdmin']::text[];
  if not found then raise exception 'FORBIDDEN' using errcode='42501'; end if;
  select * into lead from app_private.sales_consultations where consultation_id=p_lead_id and (ident.capability='SalesAdmin' or owner_staff_id=staff_id) for update;
  if not found then raise exception 'NOT_FOUND' using errcode='P0002'; end if;
  select * into req from app_private.design_requests where design_request_id=p_request_id and customer_id=lead.customer_id for update;
  if not found then raise exception 'NOT_FOUND' using errcode='P0002'; end if;
  -- A replay must return before the request is reopened below.
  select m.result into out from app_private.design_mutations m where m.actor_id=ident.user_id and m.key=p_key;
  if found then return out||jsonb_build_object('review_state','Approved'); end if;
  if cardinality(p_extras)>5 or exists(select 1 from unnest(p_extras) as e(id) where not exists(select 1 from app_private.assets a where a.asset_id=e.id and a.ownership='Dony' and a.scan_status='Safe' and a.mime_type in ('PNG','JPEG','WebP','PDF')))
    or exists(select 1 from unnest(array[p_front,p_back]) as f(id) where f.id is not null
      and not exists(select 1 from app_private.assets a where a.asset_id=f.id and a.ownership='Dony' and a.scan_status='Safe' and a.mime_type in ('PNG','JPEG','WebP')))
    or p_front is null then raise exception 'INVALID_ASSET' using errcode='22023'; end if;
  -- Positions and sizes live in the technical drawing, so the stored placement is the print area every size has on that side.
  select min(a.width_mm) as width,min(a.height_mm) as height into area from app_private.print_areas a where a.product_version_id=req.product_version_id and a.side=p_side;
  -- Staff may replace a wrongly uploaded final design. Earlier versions stay, so placed orders keep theirs.
  if req.state='Delivered' then update app_private.design_requests set state='InProgress',version=version+1,updated_at=now() where design_request_id=req.design_request_id; end if;
  out:=app_private.staff_design_workspace(p_token,'create_version',p_lead_id,p_request_id,null,p_expected_version,p_logo,p_side,0,0,area.width,area.height,p_note,p_key,p_material,p_color,p_print_method);
  select * into v from app_private.design_versions where design_version_id=(out->>'design_version_id')::uuid for update;
  select * into d from app_private.designs where design_id=v.design_id for update;
  insert into app_private.design_version_mockups(design_version_id,asset_id,back_asset_id,extra_asset_ids) values(v.design_version_id,p_front,p_back,coalesce(p_extras,'{}'));
  update app_private.design_versions set review_state='Approved' where design_version_id=v.design_version_id;
  update app_private.designs set shared_version=v.version,status='Delivered',updated_at=now() where design_id=d.design_id;
  update app_private.design_requests set state='Delivered',version=version+1,updated_at=now() where design_request_id=req.design_request_id;
  event_id:=gen_random_uuid();
  insert into app_private.outbox_events(outbox_event_id,source_module,source_entity_type,source_entity_id,event_type,payload_json) values(event_id,'MFG-05','DesignVersion',v.design_version_id,'DesignVersionShared',jsonb_build_object('design_id',d.design_id,'design_version_id',v.design_version_id));
  insert into app_private.notifications(recipient_user_id,source_event_id,type,title,body,target_route) values(req.customer_id,event_id,'DesignVersionShared','Your final design is ready','Your agreed design is now in My designs.','/design-requests/'||req.design_request_id::text);
  return out||jsonb_build_object('review_state','Approved');
end $$;
revoke all on function app_private.staff_publish_final_design(text,uuid,uuid,bigint,uuid,uuid,uuid,text,text,uuid,text,text,uuid,uuid[]) from public,anon,authenticated,service_role;
grant execute on function app_private.staff_publish_final_design(text,uuid,uuid,bigint,uuid,uuid,uuid,text,text,uuid,text,text,uuid,uuid[]) to weavelink_auth;

create table app_private.order_design_files (
  order_id uuid primary key references app_private.orders(order_id),
  front_asset_id uuid references app_private.assets(asset_id),
  back_asset_id uuid references app_private.assets(asset_id),
  logo_asset_ids uuid[] not null default '{}',
  extra_asset_ids uuid[] not null default '{}',
  -- The fabric, colour, print method and side ordered, and which of them the Customer changed on the order form.
  spec jsonb,
  customer_changed text[] not null default '{}',
  drawing_asset_id uuid references app_private.assets(asset_id),
  updated_at timestamptz not null default now()
);
alter table app_private.order_design_files enable row level security;
revoke all on app_private.order_design_files from public,anon,authenticated,service_role;
grant select,insert,update on app_private.order_design_files to weavelink_orders;
-- Visibility follows the order: the orders policies apply to the sub-query.
create policy order_design_files_rows on app_private.order_design_files to weavelink_orders
  using(exists(select 1 from app_private.orders o where o.order_id=order_design_files.order_id))
  with check(exists(select 1 from app_private.orders o where o.order_id=order_design_files.order_id));

-- The files an order of this design version takes: a Dony design brings its own front and back images, any other
-- design sends the images captured in the order form; the Customer may replace any image or logo with an own upload.
create function app_private.order_design_assets(p_design_version_id uuid,p_front uuid,p_back uuid,p_logos uuid[] default null)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare actor uuid:=nullif(current_setting('app.order_actor',true),'')::uuid; m app_private.design_version_mockups; logos jsonb;
begin
  if not exists(select 1 from app_private.design_versions v join app_private.designs d using(design_id) where v.design_version_id=p_design_version_id and d.customer_id=actor) then raise exception 'NOT_FOUND' using errcode='P0002'; end if;
  select coalesce(jsonb_agg(distinct p.asset_id),'[]') into logos from app_private.design_placements p where p.design_version_id=p_design_version_id;
  select * into m from app_private.design_version_mockups where design_version_id=p_design_version_id;
  -- Anything sent must be the Customer's own upload, or (logos) a file already placed on the design.
  if exists(select 1 from unnest(array[p_front,p_back]||coalesce(p_logos,'{}')) as f(id) where f.id is not null and not logos ? f.id::text
      and not exists(select 1 from app_private.assets a where a.asset_id=f.id and a.owner_user_id=actor and a.ownership='User' and a.scan_status='Safe' and a.mime_type in ('PNG','JPEG','WebP'))) then raise exception 'INVALID_ASSET' using errcode='22023'; end if;
  if p_logos is not null then logos:=to_jsonb(p_logos); end if;
  if m.design_version_id is null then return jsonb_build_object('front',p_front,'back',p_back,'logos',logos,'extras','[]'::jsonb); end if;
  return jsonb_build_object('front',coalesce(p_front,m.asset_id),'back',coalesce(p_back,m.back_asset_id),'logos',logos,'extras',to_jsonb(m.extra_asset_ids));
end $$;
revoke all on function app_private.order_design_assets(uuid,uuid,uuid,uuid[]) from public,anon,authenticated,service_role;
grant execute on function app_private.order_design_assets(uuid,uuid,uuid,uuid[]) to weavelink_orders;

-- Storage location of one file of an order. The caller first reads order_design_files, which applies the order scope.
create function app_private.order_design_asset(p_order_id uuid,p_asset_id uuid)
returns jsonb language sql stable security definer set search_path='' as $$
  select jsonb_build_object('storage_key',a.storage_key,'size_bytes',a.size_bytes,'mime_type',a.mime_type)
  from app_private.order_design_files f join app_private.assets a on a.asset_id=p_asset_id
  where f.order_id=p_order_id and (p_asset_id in (f.front_asset_id,f.back_asset_id,f.drawing_asset_id) or p_asset_id=any(f.logo_asset_ids) or p_asset_id=any(f.extra_asset_ids)) and a.scan_status='Safe';
$$;
revoke all on function app_private.order_design_asset(uuid,uuid) from public,anon,authenticated,service_role;
grant execute on function app_private.order_design_asset(uuid,uuid) to weavelink_orders;

create function app_private.order_drawing_asset_ok(p_asset_id uuid)
returns boolean language sql stable security definer set search_path='' as $$
  select exists(select 1 from app_private.assets a where a.asset_id=p_asset_id and a.ownership='Dony' and a.scan_status='Safe' and a.mime_type in ('PNG','JPEG','WebP','PDF'));
$$;
revoke all on function app_private.order_drawing_asset_ok(uuid) from public,anon,authenticated,service_role;
grant execute on function app_private.order_drawing_asset_ok(uuid) to weavelink_orders;

-- Fabric, colour, print method and print side of one design version, shown read-only to the Customer and Staff.
create function app_private.design_version_spec(p_design_version_id uuid)
returns jsonb language sql stable security definer set search_path='' as $$
  select jsonb_build_object('material',v.configuration_json->>'material','color',v.configuration_json->>'color',
    'print_method',(select m.name from app_private.print_methods m where m.print_method_id::text=v.configuration_json->>'print_method'),
    'sides',coalesce((select jsonb_agg(distinct p.side) from app_private.design_placements p where p.design_version_id=v.design_version_id),'[]'))
  from app_private.design_versions v join app_private.designs d using(design_id)
  where v.design_version_id=p_design_version_id
    and (current_setting('app.order_role',true) in ('Sales','SalesAdmin')
      or d.customer_id::text in (current_setting('app.order_actor',true),current_setting('app.design_customer',true)));
$$;
revoke all on function app_private.design_version_spec(uuid) from public,anon,authenticated,service_role;
grant execute on function app_private.design_version_spec(uuid) to weavelink_orders,weavelink_design;

-- The design's fabric, colour, print method and side with the Customer's order-form choices on top.
create function app_private.order_design_spec(p_design_version_id uuid,p_choices jsonb)
returns jsonb language sql stable security definer set search_path='' as $$
  with base as (select app_private.design_version_spec(p_design_version_id) as s),
  chosen as (select s,s||jsonb_strip_nulls(jsonb_build_object('material',p_choices->>'material','color',p_choices->>'color',
      'print_method',(select m.name from app_private.print_methods m where m.print_method_id::text=p_choices->>'print_method'),
      'sides',p_choices->'print_sides')) as f from base)
  select jsonb_build_object('spec',f,'changed',
    coalesce((select jsonb_agg(k) from unnest(array['material','color','print_method','sides']) as k where f->k is distinct from s->k),'[]')
    ||coalesce(p_choices->'replaced_files','[]')) from chosen;
$$;
revoke all on function app_private.order_design_spec(uuid,jsonb) from public,anon,authenticated,service_role;
grant execute on function app_private.order_design_spec(uuid,jsonb) to weavelink_orders;
