-- Derive status from customer consent and actual shared production.
create function app_private.order_merge_status(p_order uuid,p_registered boolean)
returns text language sql stable set search_path='' as $$
 select case
  when not coalesce(p_registered,false) then 'Not Registered'
  when exists (
   select 1 from app_private.batch_memberships m
   join app_private.batch_memberships peer on peer.batch_id=m.batch_id and peer.order_id<>m.order_id
   where m.order_id=p_order and m.started_at is not null and peer.started_at is not null
  ) then 'Merged'
  else 'Merging'
 end
$$;
revoke all on function app_private.order_merge_status(uuid,boolean) from public,anon,authenticated,service_role;

create or replace function app_private.sales_case_scope(p_user uuid,p_role text,p_staff uuid)
returns table(record jsonb,case_id uuid,order_id uuid,request_id uuid,stage text,customer_model text,
  customer_name text,reference text,product text,order_status text,request_status text,
  order_date timestamptz,updated_at timestamptz,owner_id uuid,due_missing boolean)
language sql stable set search_path='' as $$
 select to_jsonb(k) - 'customer_id' || jsonb_build_object(
   'owner_name',owner.full_name,
   'merge_status',app_private.order_merge_status(k.order_id,o.merge_opt_in),
   'consultation_id',case when p_role='SalesAdmin' or (c.owner_staff_id=p_staff and c.pipeline_stage<>'LEAD_IN')
     then c.consultation_id end
 ),k.case_id,k.order_id,k.request_id,k.stage,k.customer_model,k.customer_name,k.reference,k.product,
 k.order_status,k.request_status,k.order_date,k.updated_at,coalesce(a.sales_user_id,s.user_id),
 k.request_status in ('Assigned','InProgress') and k.committed_due_at is null
 from app_private.sales_case_records k
 left join app_private.orders o on o.order_id=k.order_id
 left join app_private.sales_consultations c on c.consultation_id=k.consultation_id
 left join app_private.staff_accounts s on s.staff_account_id=c.owner_staff_id
 left join app_private.customer_assignments a on k.order_id is not null and a.customer_id=k.customer_id and a.active
 left join app_private.users owner on owner.user_id=case when k.order_id is not null then a.sales_user_id else s.user_id end
 where p_role='SalesAdmin' or (p_role='Sales' and (
   (k.order_id is not null and a.sales_user_id=p_user)
   or (k.order_id is null and c.owner_staff_id=p_staff and c.pipeline_stage<>'LEAD_IN')
 ))
$$;
