-- Demo data only: every lead that already has an order gets a Sales owner, so no later-stage card shows "Unassigned".
-- Keeps a customer's current active assignment when there is one; otherwise spreads the rest across active Sales.
do $$
declare
  r record; sales_ids uuid[]; i int := 0; pick uuid; staff uuid;
begin
  select array_agg(s.user_id order by u.full_name) into sales_ids
    from app_private.staff_accounts s join app_private.users u on u.user_id=s.user_id
   where 'Sales' = any(s.roles) and s.status='Active' and u.active;
  for r in select c.consultation_id, c.customer_id, c.pipeline_stage from app_private.sales_consultations c
            where c.owner_staff_id is null and exists(select 1 from app_private.orders o where o.customer_id=c.customer_id)
            order by c.created_at loop
    select sales_user_id into pick from app_private.customer_assignments where customer_id=r.customer_id and active;
    if pick is null then
      pick := sales_ids[1 + (i % array_length(sales_ids,1))]; i := i + 1;
      insert into app_private.customer_assignments(customer_id,sales_user_id,assigned_by_user_id) values(r.customer_id,pick,pick);
    end if;
    select staff_account_id into staff from app_private.staff_accounts where user_id=pick;
    update app_private.sales_consultations
       set owner_staff_id=staff,
           pipeline_stage=case when pipeline_stage='LEAD_IN' then 'ASSIGNED' else pipeline_stage end,
           version=version+1
     where consultation_id=r.consultation_id;
  end loop;
end $$;
