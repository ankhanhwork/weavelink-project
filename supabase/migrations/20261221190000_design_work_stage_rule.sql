-- Final designs (and imported customer designs) are made while the lead is being worked by Sales:
-- Assigned, Contacted or Design & Spec Alignment. Lead In has no owner yet; from Proposal on the lead follows the order.
do $$
declare def text; patched text;
begin
  def := pg_get_functiondef('app_private.staff_design_workspace(text,text,uuid,uuid,uuid,bigint,uuid,text,numeric,numeric,numeric,numeric,text,uuid,text,text,uuid)'::regprocedure);
  patched := replace(def,
    E'    select * into lead from app_private.sales_consultations where consultation_id=p_lead_id and (ident.capability=''SalesAdmin'' or owner_staff_id=staff_id) for update;\n    if not found then raise exception ''NOT_FOUND'' using errcode=''P0002''; end if;\n    select * into req from',
    E'    select * into lead from app_private.sales_consultations where consultation_id=p_lead_id and (ident.capability=''SalesAdmin'' or owner_staff_id=staff_id) for update;\n    if not found then raise exception ''NOT_FOUND'' using errcode=''P0002''; end if;\n    if lead.pipeline_stage not in (''ASSIGNED'',''CONTACTED'',''DESIGN_CONSULTATION'') then raise exception ''REQUEST_CONFLICT'' using errcode=''40001''; end if;\n    select * into req from');
  if patched = def then raise exception 'create_version lead anchor not found'; end if;
  execute patched;
end $$;
