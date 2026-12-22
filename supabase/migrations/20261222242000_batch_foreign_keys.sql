-- Three columns of the batch tables pointed at other tables without a foreign key.
alter table app_private.batches add constraint batches_material_profile_fk foreign key (material_profile_id) references app_private.material_profiles(material_profile_id);
alter table app_private.batches add constraint batches_confirmed_by_fk foreign key (confirmed_by_user_id) references app_private.users(user_id);
alter table app_private.batch_settings add constraint batch_settings_updated_by_fk foreign key (updated_by_user_id) references app_private.users(user_id);
