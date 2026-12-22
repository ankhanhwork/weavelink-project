-- The case page edits contact facts where they are shown. Only the keys sent are changed.
create function app_private.sales_update_contact(p_token text,p_id uuid,p_version bigint,p_fields jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare ident record; staff uuid; c app_private.sales_consultations;
 v_phone text; v_org text; v_title text; v_source text;
begin
 select * into ident from app_private.resolve_session(p_token,'Staff');
 if ident.user_id is null then raise exception 'AUTHENTICATION_REQUIRED' using errcode='28000'; end if;
 select staff_account_id into staff from app_private.staff_accounts where user_id=ident.user_id and roles && array['Sales','SalesAdmin']::text[] and status='Active';
 if not found then raise exception 'FORBIDDEN' using errcode='42501'; end if;
 select * into c from app_private.sales_consultations where consultation_id=p_id for update;
 if not found or (ident.capability='Sales' and (c.owner_staff_id is distinct from staff or c.pipeline_stage='LEAD_IN')) then raise exception 'NOT_FOUND' using errcode='P0002'; end if;
 if c.version<>p_version then raise exception 'VERSION_CONFLICT' using errcode='40001'; end if;
 if c.pipeline_stage in ('CLOSED_WON','CLOSED_LOST') then raise exception 'LEAD_CLOSED' using errcode='23514'; end if;
 v_phone:=case when p_fields ? 'contact_phone' then nullif(btrim(p_fields->>'contact_phone'),'') else c.contact_phone end;
 v_org:=case when p_fields ? 'organization_name' then nullif(btrim(p_fields->>'organization_name'),'') else c.organization_name end;
 v_title:=case when p_fields ? 'contact_title' then nullif(btrim(p_fields->>'contact_title'),'') else c.contact_title end;
 v_source:=case when p_fields ? 'source' then nullif(p_fields->>'source','') else c.source end;
 if (v_phone is not null and v_phone !~ '^[0-9+(). -]{8,20}$') or char_length(coalesce(v_org,''))>200 or char_length(coalesce(v_title,''))>100
    or (v_source is not null and v_source not in ('Hotline','Zalo','Facebook','Referral','WalkIn','Other')) then
  raise exception 'INVALID_CONTACT_FIELDS' using errcode='23514';
 end if;
 update app_private.sales_consultations set contact_phone=v_phone,organization_name=v_org,contact_title=v_title,source=v_source,version=version+1,updated_at=now() where consultation_id=p_id returning * into c;
 return to_jsonb(c);
end $$;
revoke all on function app_private.sales_update_contact(text,uuid,bigint,jsonb) from public,anon,authenticated,service_role;
grant execute on function app_private.sales_update_contact(text,uuid,bigint,jsonb) to weavelink_auth;
