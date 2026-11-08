do $$
declare definition text; updated text;
begin
 select pg_get_functiondef('app_private.staff_design_workspace(text,text,uuid,uuid,uuid,bigint,uuid,text,numeric,numeric,numeric,numeric,text,uuid)'::regprocedure) into definition;
 updated:=replace(definition,
  'where product_version_id=req.product_version_id and option_type=''PrintMethod'' order by option_value limit 1',
  'where product_version_id=req.product_version_id and print_method_id is not null order by option_value limit 1');
 if updated=definition then raise exception 'Expected print-method lookup was not found'; end if;
 execute updated;
end $$;
