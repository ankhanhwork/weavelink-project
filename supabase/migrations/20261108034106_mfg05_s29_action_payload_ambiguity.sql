do $$
declare definition text;
begin
  definition:=pg_catalog.pg_get_functiondef('app_private.staff_customer_design_action(text,text,jsonb,uuid)'::regprocedure);
  if position('payload:=jsonb_build_object' in definition)=0 or position('m.payload=payload as same' in definition)=0 then
    raise exception 'Unexpected staff_customer_design_action definition';
  end if;
  definition:=replace(definition,'prior record; payload jsonb; out jsonb;','prior record; request_payload jsonb; out jsonb;');
  definition:=replace(definition,'payload:=jsonb_build_object','request_payload:=jsonb_build_object');
  definition:=replace(definition,'m.payload=payload as same','m.payload=request_payload as same');
  definition:=replace(definition,'values(ident.user_id,p_key,payload,out)','values(ident.user_id,p_key,request_payload,out)');
  execute definition;
end $$;
