do $$
declare definition text;
begin
  definition:=pg_catalog.pg_get_functiondef('app_private.staff_customer_design_action(text,text,jsonb,uuid)'::regprocedure);
  if position('option_value=side' in definition)=0 or position('a.side=side' in definition)=0 then
    raise exception 'Unexpected staff_customer_design_action geometry query';
  end if;
  definition:=replace(definition,'option_value=side','option_value=(p_payload->>''side'')');
  definition:=replace(definition,'a.side=side','a.side=(p_payload->>''side'')');
  execute definition;
end $$;
