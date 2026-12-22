-- The Batch policy promises a notice when a batch falls short; a cancelled batch is told the same way.
create function app_private.notify_batch_customers() returns trigger language plpgsql security definer set search_path='' as $$
declare event_id uuid:=gen_random_uuid();
begin
  insert into app_private.outbox_events(outbox_event_id,source_module,source_entity_type,source_entity_id,event_type,payload_json)
    values(event_id,'MFG-10','Batch',new.batch_id,'Batch'||new.status,jsonb_build_object('batch_id',new.batch_id));
  insert into app_private.notifications(recipient_user_id,source_event_id,type,title,body,target_route)
    select r.customer_id,event_id,'Batch'||new.status,
      case new.status when 'Shortfall' then 'Your batch is short' else 'Your batch was cancelled' end,
      case new.status when 'Shortfall' then 'The batch did not reach its quantity. Open your order to wait or to order alone.' else 'Open your order to order alone or to cancel it.' end,
      -- One notice per Customer: with several orders in the batch it opens the order list.
      case when count(*)=1 then '/orders/'||min(r.order_id::text) else '/orders' end
    from app_private.batch_registrations r where r.batch_id=new.batch_id and r.state in ('Reserved','Ready','Signed') group by r.customer_id;
  return new;
end $$;
revoke all on function app_private.notify_batch_customers() from public,anon,authenticated,service_role;
create trigger batch_customer_notice after update of status on app_private.batches for each row
  when (new.status is distinct from old.status and new.status in ('Shortfall','Cancelled')) execute function app_private.notify_batch_customers();
