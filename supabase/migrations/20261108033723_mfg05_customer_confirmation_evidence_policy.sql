alter table app_private.customer_provided_confirmations add column confirmation_channel text not null default 'Other' check(confirmation_channel in ('Zalo','Email','Messenger','Phone','Meeting','Other'));
alter table app_private.customer_provided_confirmations alter column confirmation_channel drop default;
create policy customer_provided_confirmation_deny_all on app_private.customer_provided_confirmations for all to public using(false) with check(false);

do $$
declare definition text;
begin
  definition:=pg_catalog.pg_get_functiondef('app_private.staff_customer_design_action(text,text,jsonb,uuid)'::regprocedure);
  if position('original_channel,staff_note,sales_interaction_id,idempotency_key' in definition)=0
     or position('values(d.design_id,ver,product_version,case p_action when ''import'' then ''CustomerProvidedImport'' else ''DonyTechnicalAdjustment'' end,''Draft'',ident.user_id,case when p_action=''import'' then channel else ''Website'' end,note,' in definition)=0 then
    raise exception 'Unexpected staff_customer_design_action definition';
  end if;
  definition:=replace(definition,'original_channel,staff_note,sales_interaction_id,idempotency_key','original_channel,confirmation_channel,staff_note,sales_interaction_id,idempotency_key');
  definition:=replace(definition,'values(v.design_version_id,ident.user_id,at_time,channel,note,interaction,p_key)','values(v.design_version_id,ident.user_id,at_time,v.original_channel,channel,note,interaction,p_key)');
  definition:=replace(definition,'jsonb_build_object(''material'',material_id,''print_method'',method_id)','jsonb_build_object(''material'',(select material_label_snapshot from app_private.product_materials where product_material_id=material_id),''print_method'',method_id)');
  execute definition;
end $$;
