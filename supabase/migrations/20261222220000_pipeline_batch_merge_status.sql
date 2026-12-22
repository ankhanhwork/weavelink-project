-- The Sales Pipeline merge badge read only the old flexible-order tables, so orders in a batch showed no merge status.
-- A batch registration now decides it: waiting while the batch fills, merged once the batch is closed for signing or confirmed.
create or replace function app_private.order_merge_status(p_order uuid,p_registered boolean)
returns text language sql stable set search_path='' as $$
 select case
  when exists (select 1 from app_private.batch_registrations r join app_private.batches b on b.batch_id=r.batch_id
   where r.order_id=p_order and r.state in ('Reserved','Ready','Signed') and b.status in ('Signing','Confirmed','Completed')) then 'Merged'
  when exists (select 1 from app_private.batch_registrations r where r.order_id=p_order and r.state in ('Reserved','Ready','Signed')) then 'Merging'
  when not coalesce(p_registered,false) then 'Not Registered'
  when exists (
   select 1 from app_private.batch_memberships m
   join app_private.batch_memberships peer on peer.batch_id=m.batch_id and peer.order_id<>m.order_id
   where m.order_id=p_order and m.started_at is not null and peer.started_at is not null
  ) then 'Merged'
  else 'Merging'
 end
$$;
