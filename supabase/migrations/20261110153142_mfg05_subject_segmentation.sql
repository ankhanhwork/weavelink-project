-- MFG-05 US-6 / S21: a placement may record subject segmentation, with the same original-asset lineage rule as solid removal.
alter table app_private.design_placements drop constraint design_placements_processing_method_check;
alter table app_private.design_placements add constraint design_placements_processing_method_check
  check(processing_method in ('Original','SolidBackgroundRemoval','SubjectSegmentation'));
alter table app_private.design_placements drop constraint design_placements_check;
alter table app_private.design_placements add constraint design_placements_check
  check((processing_method='Original' and original_asset_id is null) or
    (processing_method in ('SolidBackgroundRemoval','SubjectSegmentation') and original_asset_id is not null and original_asset_id<>asset_id));
