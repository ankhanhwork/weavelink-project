-- MFG-04 5.6.4: the design tool checks print methods against fabric composition, so the design role reads material profiles.
grant select on app_private.material_profiles to weavelink_design;
create policy design_read_material_profiles on app_private.material_profiles for select to weavelink_design using(true);
