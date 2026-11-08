grant select on app_private.customer_provided_confirmations to weavelink_design;
create policy customer_provided_confirmation_owner_read on app_private.customer_provided_confirmations for select to weavelink_design
  using(exists(select 1 from app_private.design_versions v join app_private.designs d using(design_id) where v.design_version_id=customer_provided_confirmations.design_version_id and d.customer_id=nullif(current_setting('app.design_customer',true),'')::uuid));
