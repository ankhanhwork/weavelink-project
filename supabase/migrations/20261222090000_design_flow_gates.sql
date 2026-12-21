-- Owner decision 2026-12-22: the lead profile and design route are completed in Design & Spec Alignment.
-- Contacted -> Design & Spec has no profile gate any more; Design & Spec -> Proposal needs product interest, quantity,
-- requested deadline and the design route (the requirement summary is optional) plus design readiness.
-- sales_update_lead can now set the design route (design_source) and no longer requires the summary.
do $$
declare def text; patched text;
begin
  def := replace(pg_get_functiondef('app_private.sales_advance(text,uuid,bigint,text,jsonb)'::regprocedure), E'\r\n', E'\n');
  patched := replace(def, 'if p_stage<>''CONTACTED'' and (c.requirement_summary is null or c.product_interest is null or c.estimated_quantity is null or c.requested_deadline is null) then', 'if p_stage<>''CONTACTED'' and (c.product_interest is null or c.estimated_quantity is null or c.requested_deadline is null) then');
  if patched = def then raise exception 'reopen anchor not found'; end if;
  def := patched;
  patched := regexp_replace(def, 'elsif p_stage=''DESIGN_CONSULTATION'' and c\.pipeline_stage=''CONTACTED'' then.*?returning \* into c;\n', E'elsif p_stage=''DESIGN_CONSULTATION'' and c.pipeline_stage=''CONTACTED'' then\n  null;\n');
  if patched = def then raise exception 'contacted gate anchor not found'; end if;
  def := patched;
  patched := replace(def, E'  if c.design_readiness is distinct from ''ReadyForQuotation'' then raise exception ''DESIGN_NOT_READY'' using errcode=''23514''; end if;\n else raise exception ''INVALID_STAGE_MOVE''',
    E'  if nullif(btrim(c.product_interest),'''') is null or c.estimated_quantity is null or c.requested_deadline is null then raise exception ''QUALIFICATION_REQUIRED'' using errcode=''23514''; end if;\n  if c.design_source is null then raise exception ''DESIGN_SOURCE_REQUIRED'' using errcode=''23514''; end if;\n  if c.design_readiness is distinct from ''ReadyForQuotation'' then raise exception ''DESIGN_NOT_READY'' using errcode=''23514''; end if;\n else raise exception ''INVALID_STAGE_MOVE''');
  if patched = def then raise exception 'proposal gate anchor not found'; end if;
  execute patched;

  def := replace(pg_get_functiondef('app_private.sales_update_lead(text,uuid,bigint,jsonb)'::regprocedure), E'\r\n', E'\n');
  patched := replace(def, E'v_deadline date;\nbegin', E'v_deadline date; v_src text;\nbegin');
  if patched = def then raise exception 'declare anchor not found'; end if;
  def := patched;
  patched := replace(def, E' if (v_sum is not null', E' v_src:=nullif(p_fields->>''design_source'','''');\n if v_src is not null and (v_src not in (''CustomerProvided'',''DonySupportRequired'') or (c.customer_model=''ResellerShop'' and v_src<>''CustomerProvided'')) then raise exception ''DESIGN_SOURCE_REQUIRED'' using errcode=''23514''; end if;\n if (v_sum is not null');
  if patched = def then raise exception 'validation anchor not found'; end if;
  def := patched;
  patched := replace(def, '(v_sum is null or v_prod is null or v_qty is null or v_deadline is null)', '(v_prod is null or v_qty is null or v_deadline is null)');
  if patched = def then raise exception 'qualification anchor not found'; end if;
  def := patched;
  patched := replace(def, 'requested_deadline=v_deadline,version=version+1', 'requested_deadline=v_deadline,design_source=coalesce(v_src,design_source),version=version+1');
  if patched = def then raise exception 'update anchor not found'; end if;
  execute patched;
end $$;
