create function app_private.sales_notes_reviews(p_token text,p_action text,p_id uuid,p_body text default null,p_review uuid default null,p_decision text default null,p_note text default null,p_pin boolean default false)
returns jsonb language plpgsql security definer set search_path='' as $$
declare ident record; staff uuid; c app_private.sales_consultations; r app_private.sales_admin_reviews; out jsonb;
begin
 select * into ident from app_private.resolve_session(p_token,'Staff');
 if ident.user_id is null then raise exception 'AUTHENTICATION_REQUIRED' using errcode='28000'; end if;
 select staff_account_id into staff from app_private.staff_accounts where user_id=ident.user_id and status='Active' and role in ('Sales','SalesAdmin');
 if not found then raise exception 'FORBIDDEN' using errcode='42501'; end if;
 select * into c from app_private.sales_consultations where consultation_id=p_id for update;
 if not found or (ident.capability='Sales' and c.owner_staff_id<>staff) then raise exception 'NOT_FOUND' using errcode='P0002'; end if;
 if p_action='note' then
  if char_length(btrim(coalesce(p_body,''))) not between 1 and 5000 then raise exception 'INVALID_NOTE' using errcode='22023'; end if;
  if p_pin and (select count(*) from app_private.sales_notes where consultation_id=p_id and pinned)>=3 then raise exception 'PIN_LIMIT' using errcode='23514'; end if;
  insert into app_private.sales_notes(consultation_id,author_staff_id,body,pinned) values(p_id,staff,btrim(p_body),p_pin) returning to_jsonb(sales_notes.*) into out;
  return out;
 elsif p_action='review' then
  if nullif(btrim(coalesce(p_body,'')),'') is null then raise exception 'INVALID_REVIEW' using errcode='22023'; end if;
  insert into app_private.sales_admin_reviews(consultation_id,requested_by,request_type,details) values(p_id,staff,coalesce(p_decision,'Other'),btrim(p_body)) returning to_jsonb(sales_admin_reviews.*) into out;
  return out;
 elsif p_action='decide' and ident.capability='SalesAdmin' then
  select * into r from app_private.sales_admin_reviews where review_id=p_review and consultation_id=p_id for update;
  if not found or r.status<>'Pending' or p_decision not in ('Approved','Rejected') or (p_decision='Rejected' and nullif(btrim(coalesce(p_note,'')),'') is null) then raise exception 'REVIEW_CONFLICT' using errcode='40001'; end if;
  update app_private.sales_admin_reviews set status=p_decision,decision_by=staff,decision_note=nullif(btrim(p_note),''),decided_at=now() where review_id=p_review returning to_jsonb(sales_admin_reviews.*) into out;
  return out;
 end if;
 raise exception 'FORBIDDEN' using errcode='42501';
end $$;
revoke all on function app_private.sales_notes_reviews(text,text,uuid,text,uuid,text,text,boolean) from public,anon,authenticated,service_role;
grant execute on function app_private.sales_notes_reviews(text,text,uuid,text,uuid,text,text,boolean) to weavelink_auth;
