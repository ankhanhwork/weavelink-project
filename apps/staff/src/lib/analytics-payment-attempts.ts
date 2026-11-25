// Only aggregate outcomes leave this snapshot, including retries and pending attempts.
export function paymentAttemptsSql(cohort:'cohort'|'linked_orders'){
 return `(select coalesce(jsonb_agg(to_jsonb(outcome) order by purpose,status),'[]'::jsonb)
   from (select p.purpose,p.status,count(*)::integer as count
     from app_private.payment_attempts p join ${cohort} c using(order_id)
     where p.created_at<=statement_timestamp()
     group by p.purpose,p.status) outcome) as payment_attempts`;
}
