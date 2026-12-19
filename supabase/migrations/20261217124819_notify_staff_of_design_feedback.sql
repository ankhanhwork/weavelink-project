-- Owner request 2026-12-17: Sales is notified when a Customer asks for changes to a shared design version.
create function app_private.notify_staff_of_design_feedback() returns trigger
language plpgsql security definer set search_path='' as $$
declare event_id uuid := gen_random_uuid(); d app_private.designs;
begin
  select dd.* into d from app_private.designs dd join app_private.design_versions v on v.design_id=dd.design_id
    where v.design_version_id=new.design_version_id;
  if not found then return new; end if;
  insert into app_private.outbox_events(outbox_event_id,source_module,source_entity_type,source_entity_id,event_type,payload_json)
    values(event_id,'MFG-05','DesignFeedback',new.feedback_id,'DesignFeedbackReceived',
      jsonb_build_object('design_id',d.design_id,'design_version_id',new.design_version_id));
  insert into app_private.notifications(recipient_user_id,source_event_id,type,title,body,target_route)
    select distinct on (sa.user_id) sa.user_id,event_id,'DesignFeedbackReceived',
      'A customer asked for design changes','Open the case to read the request and reply.',
      '/consultant/pipeline?lead='||c.consultation_id::text
    from app_private.sales_consultations c
    join app_private.staff_accounts sa on sa.staff_account_id=c.owner_staff_id and sa.status='Active'
    where c.customer_id=d.customer_id and c.pipeline_stage not in ('CLOSED_WON','CLOSED_LOST')
    order by sa.user_id, c.consultation_id;
  return new;
end $$;
revoke all on function app_private.notify_staff_of_design_feedback() from public,anon,authenticated,service_role;
create trigger design_feedback_notifies_staff after insert on app_private.design_feedback
  for each row execute function app_private.notify_staff_of_design_feedback();
