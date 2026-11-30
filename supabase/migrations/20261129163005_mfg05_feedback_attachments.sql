-- MFG-05 / S26 #6: a Customer revision request may carry 0-3 scanned private images.
-- Stored on the append-only feedback row so every existing read (customer S26, staff S29 to_jsonb(f)) returns them.
alter table app_private.design_feedback
  add column attachment_ids uuid[] not null default '{}' check (cardinality(attachment_ids) <= 3);

-- Attachments are set once, by the author, in the same transaction that recorded the revision decision;
-- each must be the author's own Safe User image. Nothing else on the row may change.
create function app_private.guard_feedback_attachments()
returns trigger language plpgsql security definer set search_path = '' as $function$
begin
  if tg_op = 'INSERT' then
    if cardinality(new.attachment_ids) > 0 then raise exception 'Attach images after recording the decision' using errcode = '22023'; end if;
    return new;
  end if;
  if (new.feedback_id, new.design_version_id, new.author_user_id, new.decision, new.change_request_text,
      new.preferred_colour, new.additional_notes, new.created_at, new.idempotency_key)
     is distinct from (old.feedback_id, old.design_version_id, old.author_user_id, old.decision, old.change_request_text,
      old.preferred_colour, old.additional_notes, old.created_at, old.idempotency_key)
     or cardinality(old.attachment_ids) > 0 or old.created_at <> now() then
    raise exception 'Design feedback is append-only' using errcode = '42501';
  end if;
  if (select count(distinct x) from unnest(new.attachment_ids) x) <> cardinality(new.attachment_ids)
     or exists (select 1 from unnest(new.attachment_ids) x where not exists (
       select 1 from app_private.assets a where a.asset_id = x and a.owner_user_id = new.author_user_id
         and a.ownership = 'User' and a.scan_status = 'Safe' and a.mime_type in ('PNG', 'JPEG', 'WebP'))) then
    raise exception 'Invalid feedback attachment' using errcode = '22023';
  end if;
  return new;
end;
$function$;
revoke execute on function app_private.guard_feedback_attachments() from public, anon, authenticated, service_role;
create trigger design_feedback_attachments before insert or update on app_private.design_feedback
  for each row execute function app_private.guard_feedback_attachments();

grant update (attachment_ids) on app_private.design_feedback to weavelink_design;
create policy design_feedback_owner_attach on app_private.design_feedback for update to weavelink_design
  using (author_user_id = (nullif(current_setting('app.design_customer', true), ''))::uuid)
  with check (author_user_id = (nullif(current_setting('app.design_customer', true), ''))::uuid);

-- S29: assigned Sales / Sales Admin may open feedback attachments of a design they can already read.
create or replace function app_private.staff_customer_design_read(p_token text, p_design_id uuid, p_asset_id uuid default null)
 returns jsonb language plpgsql security definer set search_path to '' as $function$
declare ident record; staff_id uuid; d app_private.designs; req app_private.design_requests; allowed boolean; has_request boolean; result jsonb;
begin
  select * into ident from app_private.resolve_session(p_token,'Staff');
  if ident.user_id is null or ident.capability not in ('Sales','SalesAdmin') then raise exception 'AUTHENTICATION_REQUIRED' using errcode='28000'; end if;
  select staff_account_id into staff_id from app_private.staff_accounts where user_id=ident.user_id and status='Active' and roles && array['Sales','SalesAdmin']::text[];
  if not found then raise exception 'FORBIDDEN' using errcode='42501'; end if;
  select * into d from app_private.designs where design_id=p_design_id;
  if not found then raise exception 'NOT_FOUND' using errcode='P0002'; end if;
  select * into req from app_private.design_requests where design_request_id=d.source_design_request_id; has_request:=found;
  select exists(select 1 from app_private.sales_consultations c where c.customer_id=d.customer_id and c.customer_model is not null and c.pipeline_stage not in ('CLOSED_WON','CLOSED_LOST') and (ident.capability='SalesAdmin' or c.owner_staff_id=staff_id)) into allowed;
  if not allowed or (d.source_design_request_id is not null and (not has_request or req.state not in ('Assigned','InProgress','Delivered'))) then raise exception 'NOT_FOUND' using errcode='P0002'; end if;
  if p_asset_id is not null then
    select jsonb_build_object('storage_key',a.storage_key,'size_bytes',a.size_bytes,'mime_type',a.mime_type) into result from app_private.assets a
     where a.asset_id=p_asset_id and (
       exists(select 1 from app_private.design_placements pl join app_private.design_versions v using(design_version_id) where v.design_id=d.design_id and pl.asset_id=p_asset_id)
       or exists(select 1 from app_private.design_feedback f join app_private.design_versions v using(design_version_id) where v.design_id=d.design_id and p_asset_id=any(f.attachment_ids)));
    if result is null then raise exception 'NOT_FOUND' using errcode='P0002'; end if;
    return result;
  end if;
  select jsonb_build_object('design_id',d.design_id,'lead_id',(select c.consultation_id from app_private.sales_consultations c where c.customer_id=d.customer_id and (ident.capability='SalesAdmin' or c.owner_staff_id=staff_id) order by c.updated_at desc limit 1),
    'customer_id',d.customer_id,'product_id',d.product_id,'request_id',req.design_request_id,'request_state',req.state,'request_version',req.version,'requirements',req.requirements,'status',d.status,'current_version',d.current_version,'shared_version',d.shared_version,
    'versions',coalesce((select jsonb_agg(jsonb_build_object('design_version_id',v.design_version_id,'version',v.version,'source',v.source,'review_state',v.review_state,'change_note',v.change_note,'original_channel',v.original_channel,'created_at',v.created_at,'confirmation',(select jsonb_build_object('confirmed_by_user_id',c.confirmed_by_user_id,'confirmed_at',c.confirmed_at,'original_channel',c.original_channel,'staff_note',c.staff_note,'sales_interaction_id',c.sales_interaction_id) from app_private.customer_provided_confirmations c where c.design_version_id=v.design_version_id),'assets',coalesce((select jsonb_agg(jsonb_build_object('asset_id',pl.asset_id,'side',pl.side) order by pl.placement_id) from app_private.design_placements pl where pl.design_version_id=v.design_version_id),'[]')) order by v.version desc) from app_private.design_versions v where v.design_id=d.design_id),'[]'),
    'collaboration',(select coalesce(jsonb_agg(jsonb_build_object('design_version_id',v.design_version_id,'feedback',(select to_jsonb(f) from app_private.design_feedback f where f.design_version_id=v.design_version_id),'replies',coalesce((select jsonb_agg(jsonb_build_object('staff_reply_id',s.staff_reply_id,'reply_text',s.reply_text,'created_at',s.created_at) order by s.created_at) from app_private.staff_replies s where s.design_version_id=v.design_version_id),'[]')) order by v.version desc),'[]') from app_private.design_versions v where v.design_id=d.design_id)) into result;
  return result;
end;
$function$;
