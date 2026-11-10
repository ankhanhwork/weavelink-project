-- MFG-11 §5.7 retention: analytics-only entry/intent facts expire after 13 calendar months, but a journey is kept while
-- any of its milestones falls inside the 12-month reporting window or a linked order is still open. Orders, quotes,
-- designs, payments and contracts belong to their owning modules and are never deleted here.
create function app_private.analytics_retire_journey_facts(p_limit integer default 500) returns jsonb
language plpgsql security definer set search_path='' as $$
declare raw_cutoff timestamptz:=statement_timestamp()-interval '13 months'; window_start timestamptz:=statement_timestamp()-interval '12 months';
  retired uuid[]; orders_n integer; quotes_n integer; checkouts_n integer; designs_n integer; journeys_n integer; entries_n integer;
begin
  if p_limit is null or p_limit<1 or p_limit>5000 then raise exception 'INVALID_LIMIT' using errcode='22023'; end if;
  select coalesce(array_agg(journey_id),'{}') into retired from (
    select j.journey_id from app_private.analytics_journeys j
    where j.occurred_at<raw_cutoff
      and not exists(select 1 from app_private.analytics_design_attribution a where a.journey_id=j.journey_id and a.occurred_at>=window_start)
      and not exists(select 1 from app_private.analytics_checkouts c where c.journey_id=j.journey_id and c.occurred_at>=window_start)
      and not exists(select 1 from app_private.analytics_quote_attribution q where q.journey_id=j.journey_id and q.occurred_at>=window_start)
      and not exists(select 1 from app_private.analytics_order_attribution oa join app_private.orders o using(order_id)
        where oa.journey_id=j.journey_id and (oa.occurred_at>=window_start or o.created_at>=window_start or o.status not in ('Completed','Cancelled')))
    order by j.occurred_at,j.journey_id limit p_limit) eligible;
  delete from app_private.analytics_order_attribution where journey_id=any(retired); get diagnostics orders_n=row_count;
  delete from app_private.analytics_quote_attribution where journey_id=any(retired); get diagnostics quotes_n=row_count;
  delete from app_private.analytics_checkouts where journey_id=any(retired); get diagnostics checkouts_n=row_count;
  delete from app_private.analytics_design_attribution where journey_id=any(retired); get diagnostics designs_n=row_count;
  delete from app_private.analytics_journeys where journey_id=any(retired); get diagnostics journeys_n=row_count;
  -- An old product entry goes only once no remaining journey still references it.
  delete from app_private.analytics_product_entries e where e.product_entry_id in (
    select p.product_entry_id from app_private.analytics_product_entries p where p.occurred_at<raw_cutoff
      and not exists(select 1 from app_private.analytics_journeys j where j.product_entry_id=p.product_entry_id)
    order by p.occurred_at,p.product_entry_id limit p_limit);
  get diagnostics entries_n=row_count;
  return jsonb_build_object('journeys',journeys_n,'product_entries',entries_n,'design_links',designs_n,'checkouts',checkouts_n,'quote_links',quotes_n,'order_links',orders_n);
end $$;
revoke all on function app_private.analytics_retire_journey_facts(integer) from public,anon,authenticated,service_role;
grant execute on function app_private.analytics_retire_journey_facts(integer) to weavelink_analytics_worker;
