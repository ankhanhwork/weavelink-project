-- R7-2/R7-3 link (MFG-10 BR-004, US-1.2/US-1.5): quote eligibility must know whether a ScheduledOpen run on the same
-- capacity profile could still take the order. Customers cannot read runs, so this returns only per-run aggregates
-- (start date, quantity, earliest member commitment) and never another customer's order, identity or terms.
create function app_private.open_run_ledger(p_capacity_profile_id uuid)
returns table(batch_id uuid,status text,start_date date,total_quantity integer,min_due date)
language sql stable security definer set search_path='' as $$
  select b.batch_id,b.status,(b.scheduled_start_at at time zone 'Asia/Ho_Chi_Minh')::date,b.total_quantity,
    (select min(coalesce(r.production_due_date,
        ((select max(p.settled_at) from app_private.payment_attempts p where p.order_id=m.order_id and p.purpose='DEPOSIT' and p.status='Succeeded') at time zone 'Asia/Ho_Chi_Minh')::date+7))
      from app_private.batch_memberships m left join app_private.production_readiness r on r.order_id=m.order_id where m.batch_id=b.batch_id and m.active)
  from app_private.production_batches b
  where b.capacity_profile_id=p_capacity_profile_id and b.status<>'Completed'
    and nullif(current_setting('app.order_actor',true),'') is not null
  order by b.approved_at
$$;
revoke all on function app_private.open_run_ledger(uuid) from public,anon,authenticated,service_role;
grant execute on function app_private.open_run_ledger(uuid) to weavelink_orders;
