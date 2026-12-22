-- Owner decision 2026-12-22: no manual quotation checklist (the system warns about real gaps), and Add lead's source is optional.
do $do$ declare def text; patched text; begin
  def := pg_get_functiondef('app_private.sales_design_consultation(text,text,uuid,bigint,jsonb)'::regprocedure);
  patched := regexp_replace(def,'foreach k in array v_keys loop.*?end loop;','');
  if patched = def then raise exception 'CHECKLIST_GATE_NOT_FOUND'; end if;
  def := patched;
  -- A customer who designs alone needs no linked design before a quotation.
  patched := replace(def,'if not exists(select 1 from app_private.sales_lead_designs where consultation_id=p_id and design_scope=''InScope'') then',
    'if c.design_source is distinct from ''CustomerProvided'' and not exists(select 1 from app_private.sales_lead_designs where consultation_id=p_id and design_scope=''InScope'') then');
  if patched = def then raise exception 'SCOPE_GATE_NOT_FOUND'; end if;
  execute patched;

  def := pg_get_functiondef('app_private.sales_add_lead(text,jsonb,uuid)'::regprocedure);
  patched := replace(replace(def,' or nullif(f->>''source'','''') is null',''),'source=f->>''source''','source=nullif(f->>''source'','''')');
  if patched = def then raise exception 'SOURCE_RULE_NOT_FOUND'; end if;
  execute patched;
end $do$;
