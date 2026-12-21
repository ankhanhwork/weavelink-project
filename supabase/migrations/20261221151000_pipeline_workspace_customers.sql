-- The Add lead list comes from sales_pipeline_workspace (the board API), not sales_pipeline: offer customers that only ordered
-- directly too, and send their email so two customers with one name can be told apart.
do $$
declare def text; patched text;
begin
  def := pg_get_functiondef(to_regprocedure((
    select p.oid::regprocedure::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'app_private' and p.proname = 'sales_pipeline_workspace')));
  patched := replace(def,
    $a$jsonb_build_object('user_id',x.user_id,'full_name',x.full_name)) from (select distinct u.user_id,u.full_name from app_private.users u join app_private.design_requests r on r.customer_id=u.user_id where u.active and not exists($a$,
    $b$jsonb_build_object('user_id',x.user_id,'full_name',x.full_name,'email',x.email) order by x.full_name) from (select u.user_id,u.full_name,u.email from app_private.users u where u.active and u.customer_capability and (exists(select 1 from app_private.design_requests r where r.customer_id=u.user_id) or exists(select 1 from app_private.orders o where o.customer_id=u.user_id)) and not exists($b$);
  if patched = def then raise exception 'sales_pipeline_workspace anchor not found'; end if;
  execute patched;
end $$;
