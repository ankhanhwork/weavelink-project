-- Sales Admin may reclassify a customer-declared lead while it is still in Lead In.
do $$
declare def text := pg_get_functiondef('app_private.sales_pipeline'::regproc); patched text;
begin
  patched := replace(def, $a$if lead.customer_model is not null or lead.pipeline_stage<>'LEAD_IN' or$a$, $b$if lead.pipeline_stage<>'LEAD_IN' or$b$);
  if patched = def then raise exception 'sales_pipeline classify rule not found'; end if;
  execute patched;
end $$;
