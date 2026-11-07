create or replace function app_private.staff_design_feedback(p_token_hash text,p_design_id uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare ident record; staff_id uuid; d app_private.designs; r app_private.design_requests; out jsonb;
begin
 select * into ident from app_private.resolve_session(p_token_hash,'Staff');
 if ident.user_id is null or ident.capability not in ('Sales','SalesAdmin') then raise exception 'AUTHENTICATION_REQUIRED' using errcode='28000'; end if;
 select staff_account_id into staff_id from app_private.staff_accounts where user_id=ident.user_id and status='Active' and role in ('Sales','SalesAdmin');
 select * into d from app_private.designs where design_id=p_design_id;
 select * into r from app_private.design_requests where design_request_id=d.source_design_request_id;
 if not found or not exists(select 1 from app_private.sales_consultations c where c.customer_id=r.customer_id and (ident.capability='SalesAdmin' or c.owner_staff_id=staff_id)) then raise exception 'NOT_FOUND' using errcode='P0002'; end if;
 select coalesce(jsonb_agg(jsonb_build_object('design_version_id',v.design_version_id,'feedback',(select to_jsonb(f) from app_private.design_feedback f where f.design_version_id=v.design_version_id),'replies',coalesce((select jsonb_agg(jsonb_build_object('staff_reply_id',s.staff_reply_id,'reply_text',s.reply_text,'created_at',s.created_at) order by s.created_at) from app_private.staff_replies s where s.design_version_id=v.design_version_id),'[]'))),'[]') into out from app_private.design_versions v where v.design_id=d.design_id;
 return out;
end $$;
revoke all on function app_private.staff_design_feedback(text,uuid) from public,anon,authenticated,service_role;
grant execute on function app_private.staff_design_feedback(text,uuid) to weavelink_auth;

create or replace function app_private.reply_to_design_feedback(p_token_hash text,p_design_version_id uuid,p_expected_version bigint,p_reply_text text,p_key uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare ident record; staff_id uuid; v app_private.design_versions; d app_private.designs; r app_private.design_requests; f app_private.design_feedback; prior record; reply app_private.staff_replies; event_id uuid; out jsonb; payload jsonb;
begin
 select * into ident from app_private.resolve_session(p_token_hash,'Staff');
 if ident.user_id is null or ident.capability not in ('Sales','SalesAdmin') then raise exception 'AUTHENTICATION_REQUIRED' using errcode='28000'; end if;
 select staff_account_id into staff_id from app_private.staff_accounts where user_id=ident.user_id and status='Active' and role in ('Sales','SalesAdmin');
 if not found then raise exception 'FORBIDDEN' using errcode='42501'; end if;
 if p_key is null or char_length(btrim(p_reply_text)) not between 1 and 5000 then raise exception 'INVALID_REPLY' using errcode='22023'; end if;
 perform pg_advisory_xact_lock(hashtextextended(ident.user_id::text||':'||p_key::text,0));
 payload:=jsonb_build_object('action','reply','design_version_id',p_design_version_id,'expected_version',p_expected_version,'reply_text',btrim(p_reply_text));
 select m.payload=payload as same,m.result into prior from app_private.design_mutations m where m.actor_id=ident.user_id and m.key=p_key;
 if found then if not prior.same then raise exception 'KEY_CONFLICT' using errcode='23505'; end if; return prior.result; end if;
 select * into v from app_private.design_versions where design_version_id=p_design_version_id for update;
 if not found or v.version<>p_expected_version then raise exception 'VERSION_CONFLICT' using errcode='40001'; end if;
 select * into d from app_private.designs where design_id=v.design_id;
 select * into r from app_private.design_requests where design_request_id=d.source_design_request_id for update;
 select * into f from app_private.design_feedback where design_version_id=v.design_version_id;
 if not found or f.decision<>'RevisionRequested' or r.state<>'InProgress' or not exists(select 1 from app_private.sales_consultations c where c.customer_id=r.customer_id and (ident.capability='SalesAdmin' or c.owner_staff_id=staff_id)) then raise exception 'NOT_FOUND' using errcode='P0002'; end if;
 insert into app_private.staff_replies(design_version_id,author_staff_id,reply_text,idempotency_key) values(v.design_version_id,staff_id,btrim(p_reply_text),p_key) returning * into reply;
 event_id:=gen_random_uuid();
 insert into app_private.outbox_events(outbox_event_id,source_module,source_entity_type,source_entity_id,event_type,payload_json) values(event_id,'MFG-05','DesignVersion',v.design_version_id,'StaffReplyRecorded',jsonb_build_object('design_version_id',v.design_version_id,'request_id',r.design_request_id));
 insert into app_private.notifications(recipient_user_id,source_event_id,type,title,body,target_route) values(r.customer_id,event_id,'StaffReplyRecorded','Dony replied to your design feedback','Open your design request to read the reply.','/design-requests/'||r.design_request_id::text);
 out:=jsonb_build_object('staff_reply_id',reply.staff_reply_id,'design_version_id',v.design_version_id,'created_at',reply.created_at);
 insert into app_private.design_mutations(actor_id,key,payload,result) values(ident.user_id,p_key,payload,out);
 return out;
end $$;
revoke all on function app_private.reply_to_design_feedback(text,uuid,bigint,text,uuid) from public,anon,authenticated,service_role;
grant execute on function app_private.reply_to_design_feedback(text,uuid,bigint,text,uuid) to weavelink_auth;
