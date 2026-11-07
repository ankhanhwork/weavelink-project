create function app_private.sales_log_interaction(p_token text,p_id uuid,p_type text,p_channel text,p_summary text,p_occurred timestamptz)
returns uuid language plpgsql security definer set search_path='' as $$
declare ident record; staff uuid; lead app_private.sales_consultations; result uuid;
begin
 select * into ident from app_private.resolve_session(p_token,'Staff');
 if ident.user_id is null then raise exception 'AUTHENTICATION_REQUIRED' using errcode='28000'; end if;
 select staff_account_id into staff from app_private.staff_accounts where user_id=ident.user_id and role in ('Sales','SalesAdmin') and status='Active';
 if not found then raise exception 'FORBIDDEN' using errcode='42501'; end if;
 select * into lead from app_private.sales_consultations where consultation_id=p_id for update;
 if not found or (ident.capability='Sales' and lead.owner_staff_id<>staff) then raise exception 'NOT_FOUND' using errcode='P0002'; end if;
 if p_type not in ('General','DesignDiscussion') or p_channel not in ('Phone','Email','Zalo','Messenger','Meeting','Other') or char_length(btrim(p_summary)) not between 1 and 5000 or p_occurred>now() then raise exception 'INVALID_INTERACTION' using errcode='22023'; end if;
 insert into app_private.sales_interactions(consultation_id,actor_staff_id,occurred_at,interaction_type,channel,summary) values(p_id,staff,p_occurred,p_type,p_channel,btrim(p_summary)) returning interaction_id into result;
 return result;
end $$;
revoke all on function app_private.sales_log_interaction(text,uuid,text,text,text,timestamptz) from public,anon,authenticated,service_role;
grant execute on function app_private.sales_log_interaction(text,uuid,text,text,text,timestamptz) to weavelink_auth;
