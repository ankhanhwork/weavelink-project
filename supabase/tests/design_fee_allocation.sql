begin;
set local role weavelink_orders;
select set_config('app.order_actor',gen_random_uuid()::text,true);
do $$
begin
  begin
    perform app_private.quote_design_fee(gen_random_uuid());
    raise exception 'Unauthorized DesignRequest fee read was accepted';
  exception when insufficient_privilege then null;
  end;
  begin
    perform app_private.allocate_design_fee(gen_random_uuid(),gen_random_uuid(),0);
    raise exception 'Unauthorized DesignRequest fee allocation was accepted';
  exception when insufficient_privilege then null;
  end;
end $$;
rollback;
