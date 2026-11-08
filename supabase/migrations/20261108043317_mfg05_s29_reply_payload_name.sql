do $$
declare definition text;
begin
  definition:=pg_catalog.pg_get_functiondef('app_private.reply_to_design_feedback(text,uuid,bigint,text,uuid)'::regprocedure);
  if position('payload jsonb;' in definition)=0 or position('m.payload=payload as same' in definition)=0 or position('values(ident.user_id,p_key,payload,out)' in definition)=0 then
    raise exception 'Unexpected reply_to_design_feedback definition';
  end if;
  definition:=replace(definition,'payload jsonb;','request_payload jsonb;');
  definition:=replace(definition,'payload:=jsonb_build_object(','request_payload:=jsonb_build_object(');
  definition:=replace(definition,'m.payload=payload as same','m.payload=request_payload as same');
  definition:=replace(definition,'values(ident.user_id,p_key,payload,out)','values(ident.user_id,p_key,request_payload,out)');
  execute definition;
end $$;
