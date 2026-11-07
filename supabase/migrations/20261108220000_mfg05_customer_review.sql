create table app_private.design_feedback (
  feedback_id uuid primary key default gen_random_uuid(),
  design_version_id uuid not null references app_private.design_versions(design_version_id),
  author_user_id uuid not null references app_private.users(user_id),
  decision text not null check(decision='RevisionRequested'),
  change_request_text text not null check(char_length(btrim(change_request_text)) between 10 and 500),
  preferred_colour text check(preferred_colour is null or char_length(preferred_colour)<=500),
  additional_notes text check(additional_notes is null or char_length(additional_notes)<=500),
  created_at timestamptz not null default now(), idempotency_key uuid not null,
  unique(author_user_id,idempotency_key), unique(design_version_id)
);
create table app_private.customer_approvals (
  approval_id uuid primary key default gen_random_uuid(),
  design_version_id uuid not null unique references app_private.design_versions(design_version_id),
  customer_id uuid not null references app_private.users(user_id),
  approved_at timestamptz not null default now(), request_version bigint not null, idempotency_key uuid not null,
  unique(customer_id,idempotency_key)
);
create table app_private.staff_replies (
  staff_reply_id uuid primary key default gen_random_uuid(),
  design_version_id uuid not null references app_private.design_versions(design_version_id),
  author_staff_id uuid not null references app_private.staff_accounts(staff_account_id),
  reply_text text not null check(char_length(btrim(reply_text)) between 1 and 5000),
  created_at timestamptz not null default now(), idempotency_key uuid not null,
  unique(author_staff_id,idempotency_key)
);

grant select,insert on app_private.design_feedback,app_private.customer_approvals,app_private.staff_replies to weavelink_design;
create policy design_shared_version_owner_read on app_private.design_versions for select to weavelink_design
 using(review_state in ('SharedForReview','Approved','Superseded') and exists(select 1 from app_private.designs d where d.design_id=design_versions.design_id and d.customer_id=nullif(current_setting('app.design_customer',true),'')::uuid));
create policy design_feedback_owner_read on app_private.design_feedback for select to weavelink_design
 using(exists(select 1 from app_private.design_versions v join app_private.designs d using(design_id) where v.design_version_id=design_feedback.design_version_id and d.customer_id=nullif(current_setting('app.design_customer',true),'')::uuid and v.review_state in ('SharedForReview','Approved','Superseded')));
create policy design_feedback_owner_insert on app_private.design_feedback for insert to weavelink_design
 with check(author_user_id=nullif(current_setting('app.design_customer',true),'')::uuid and exists(select 1 from app_private.design_versions v join app_private.designs d using(design_id) where v.design_version_id=design_feedback.design_version_id and d.customer_id=author_user_id and d.current_version=v.version and v.review_state='SharedForReview'));
create policy customer_approval_owner_read on app_private.customer_approvals for select to weavelink_design
 using(customer_id=nullif(current_setting('app.design_customer',true),'')::uuid);
create policy customer_approval_owner_insert on app_private.customer_approvals for insert to weavelink_design
 with check(customer_id=nullif(current_setting('app.design_customer',true),'')::uuid and exists(select 1 from app_private.design_versions v join app_private.designs d using(design_id) where v.design_version_id=customer_approvals.design_version_id and d.customer_id=customer_approvals.customer_id and d.current_version=v.version and v.review_state='SharedForReview'));
create policy staff_replies_owner_read on app_private.staff_replies for select to weavelink_design
 using(exists(select 1 from app_private.design_versions v join app_private.designs d using(design_id) where v.design_version_id=staff_replies.design_version_id and d.customer_id=nullif(current_setting('app.design_customer',true),'')::uuid and v.review_state in ('SharedForReview','Approved','Superseded')));

create or replace function app_private.guard_design_content() returns trigger language plpgsql security invoker set search_path='' as $$
begin
  if TG_OP='UPDATE' and TG_TABLE_NAME='design_versions' and old.review_state='SharedForReview' and new.review_state='Approved'
    and (to_jsonb(new)-'review_state')=(to_jsonb(old)-'review_state') then return new; end if;
  if TG_OP='INSERT' and TG_TABLE_NAME='design_placements' then
    if exists(select 1 from app_private.design_versions v where v.design_version_id=new.design_version_id and v.creation_tx=txid_current()) then return new; end if;
  end if;
  raise exception 'IMMUTABLE_DESIGN_CONTENT' using errcode='23514';
end $$;
revoke all on function app_private.guard_design_content() from public,anon,authenticated,service_role;
drop trigger self_design_next_version on app_private.designs;
create or replace function app_private.guard_self_design_version() returns trigger language plpgsql security invoker set search_path='' as $$
begin
  if new.customer_id is distinct from old.customer_id or new.product_id is distinct from old.product_id or new.source_design_request_id is distinct from old.source_design_request_id
    or not (new.current_version=old.current_version+1 or (new.current_version=old.current_version and old.status='ProofDelivered' and new.status='Delivered')) then
    raise exception 'INVALID_DESIGN_VERSION' using errcode='23514';
  end if;
  return new;
end $$;
revoke all on function app_private.guard_self_design_version() from public,anon,authenticated,service_role;
create trigger self_design_next_version before update on app_private.designs for each row execute function app_private.guard_self_design_version();

create or replace function app_private.review_shared_design(p_token text,p_design_id uuid,p_expected_version bigint,p_action text,p_feedback jsonb,p_key uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare ident record; d app_private.designs; v app_private.design_versions; r app_private.design_requests; existing app_private.design_feedback; prior record; out jsonb; request_payload jsonb;
begin
  select * into ident from app_private.resolve_session(p_token,'Customer');
  if ident.user_id is null or ident.capability<>'Customer' then raise exception 'AUTHENTICATION_REQUIRED' using errcode='28000'; end if;
  if p_key is null or p_action not in ('approve','revision') then raise exception 'INVALID_INPUT' using errcode='22023'; end if;
  perform pg_advisory_xact_lock(hashtextextended(ident.user_id::text||':'||p_key::text,0));
  request_payload:=jsonb_build_object('design_id',p_design_id,'expected_version',p_expected_version,'action',p_action,'feedback',coalesce(p_feedback,'{}'));
  select m.payload=request_payload as same,m.result into prior from app_private.design_mutations m where m.actor_id=ident.user_id and m.key=p_key;
  if found then if not prior.same then raise exception 'KEY_CONFLICT' using errcode='23505'; end if; return prior.result; end if;
  select * into d from app_private.designs where design_id=p_design_id and customer_id=ident.user_id for update;
  if not found then raise exception 'NOT_FOUND' using errcode='P0002'; end if;
  select * into v from app_private.design_versions where design_id=d.design_id and version=d.current_version for update;
  if not found or d.current_version<>p_expected_version or d.status<>'ProofDelivered' or v.review_state<>'SharedForReview' or v.source not in ('DonyDesign','DonyTechnicalAdjustment') then raise exception 'REVIEW_CONFLICT' using errcode='40001'; end if;
  select * into existing from app_private.design_feedback where design_version_id=v.design_version_id;
  if found then raise exception 'REVIEW_CONFLICT' using errcode='40001'; end if;
  select * into r from app_private.design_requests where design_request_id=d.source_design_request_id for update;
  if d.source_design_request_id is not null and (not found or r.state<>'InProgress') then raise exception 'REQUEST_CONFLICT' using errcode='40001'; end if;
  if p_action='approve' then
    if p_feedback<>'{}'::jsonb then raise exception 'INVALID_INPUT' using errcode='22023'; end if;
    insert into app_private.customer_approvals(design_version_id,customer_id,request_version,idempotency_key) values(v.design_version_id,ident.user_id,p_expected_version,p_key) returning to_jsonb(customer_approvals.*) into out;
    update app_private.design_versions set review_state='Approved' where design_version_id=v.design_version_id;
    update app_private.designs set status='Delivered',updated_at=now() where design_id=d.design_id;
    if d.source_design_request_id is not null then update app_private.design_requests set state='Delivered',version=version+1,updated_at=now() where design_request_id=r.design_request_id; end if;
    out:=jsonb_build_object('design_id',d.design_id,'design_version_id',v.design_version_id,'status','Delivered','decision','Approved');
  else
    if jsonb_typeof(p_feedback)<>'object' or (p_feedback-ARRAY['change_request_text','preferred_colour','additional_notes'])<>'{}'::jsonb then raise exception 'INVALID_INPUT' using errcode='22023'; end if;
    insert into app_private.design_feedback(design_version_id,author_user_id,decision,change_request_text,preferred_colour,additional_notes,idempotency_key)
      values(v.design_version_id,ident.user_id,'RevisionRequested',btrim(p_feedback->>'change_request_text'),nullif(btrim(p_feedback->>'preferred_colour'),''),nullif(btrim(p_feedback->>'additional_notes'),''),p_key)
      returning to_jsonb(design_feedback.*) into out;
    out:=jsonb_build_object('design_id',d.design_id,'design_version_id',v.design_version_id,'status','ProofDelivered','decision','RevisionRequested','feedback_id',out->'feedback_id');
  end if;
  insert into app_private.outbox_events(source_module,source_entity_type,source_entity_id,event_type,payload_json) values('MFG-05','DesignVersion',v.design_version_id,case when p_action='approve' then 'CustomerApprovalRecorded' else 'DesignFeedbackReceived' end,jsonb_build_object('design_id',d.design_id,'design_version_id',v.design_version_id));
  insert into app_private.design_mutations(actor_id,key,payload,result) values(ident.user_id,p_key,request_payload,out);
  return out;
end $$;
revoke all on function app_private.review_shared_design(text,uuid,bigint,text,jsonb,uuid) from public,anon,authenticated,service_role;
grant execute on function app_private.review_shared_design(text,uuid,bigint,text,jsonb,uuid) to weavelink_design;
