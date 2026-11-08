grant select,insert on app_private.design_mutations to weavelink_design_admin;
create policy design_mutation_admin_read on app_private.design_mutations for select to weavelink_design_admin
 using(actor_id=(select nullif(current_setting('app.design_admin',true),'')::uuid));
create policy design_mutation_admin_insert on app_private.design_mutations for insert to weavelink_design_admin
 with check(actor_id=(select nullif(current_setting('app.design_admin',true),'')::uuid));
