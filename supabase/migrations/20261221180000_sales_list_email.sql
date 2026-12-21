-- The Assign popup shows each Sales' email next to the name (Sales Admin only; both lists are Sales Admin only already).
do $$
declare def text; patched text;
begin
  def := pg_get_functiondef(to_regprocedure((select p.oid::regprocedure::text from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='app_private' and p.proname='sales_pipeline_workspace')));
  patched := replace(def, $a$jsonb_build_object('user_id',s.user_id,'full_name',u.full_name,'open_leads',$a$, $b$jsonb_build_object('user_id',s.user_id,'full_name',u.full_name,'email',u.email,'open_leads',$b$);
  if patched = def then raise exception 'workspace sales anchor not found'; end if;
  execute patched;
  def := pg_get_functiondef('app_private.sales_pipeline(text,text,jsonb,uuid)'::regprocedure);
  patched := replace(def, $a$jsonb_build_object('user_id',s.user_id,'full_name',u.full_name)) from app_private.staff_accounts s$a$, $b$jsonb_build_object('user_id',s.user_id,'full_name',u.full_name,'email',u.email)) from app_private.staff_accounts s$b$);
  if patched = def then raise exception 'list sales anchor not found'; end if;
  execute patched;
end $$;
