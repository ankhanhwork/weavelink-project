-- A Dony-made design cannot be re-saved by the Customer, so it stays orderable on the current Published
-- product version (ordering re-checks placement, options and pricing); a self-design still needs a re-save (S20/S25).
create or replace function app_private.design_orderable(p_design uuid) returns boolean language sql stable security definer set search_path='' as $$
  select exists(select 1 from app_private.designs d join app_private.design_versions v on v.design_id=d.design_id and v.version=d.current_version
    join app_private.products p on p.product_id=d.product_id join app_private.product_versions pv on pv.product_id=p.product_id and pv.version=p.current_version
    where d.design_id=p_design and v.review_state='Approved' and d.status in ('Saved','Delivered') and p.status='Published'
      and (v.source<>'CustomerUploaded' or v.product_version_id=pv.product_version_id))
$$;
revoke all on function app_private.design_orderable(uuid) from public,anon,authenticated,service_role;
