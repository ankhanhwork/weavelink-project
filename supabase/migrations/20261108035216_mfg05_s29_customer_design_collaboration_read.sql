do $$
declare definition text;
begin
  definition:=pg_catalog.pg_get_functiondef('app_private.staff_customer_design_read(text,uuid,uuid)'::regprocedure);
  if position('''collaboration'',''[]''::jsonb' in definition)=0 then raise exception 'Unexpected staff_customer_design_read definition'; end if;
  definition:=replace(definition,'''collaboration'',''[]''::jsonb',
    $replacement$'collaboration',(select coalesce(jsonb_agg(jsonb_build_object('design_version_id',v.design_version_id,'feedback',(select to_jsonb(f) from app_private.design_feedback f where f.design_version_id=v.design_version_id),'replies',coalesce((select jsonb_agg(jsonb_build_object('staff_reply_id',s.staff_reply_id,'reply_text',s.reply_text,'created_at',s.created_at) order by s.created_at) from app_private.staff_replies s where s.design_version_id=v.design_version_id),'[]')) order by v.version desc),'[]') from app_private.design_versions v where v.design_id=d.design_id)$replacement$);
  execute definition;
end $$;
