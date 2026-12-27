-- Owner answer C-07 (2026-12-22): the public phone, email and address all come from System configuration (S49).
-- company_email is optional so earlier configuration versions stay valid.
create or replace function app_private.system_config_valid(p_values jsonb) returns boolean
language sql immutable set search_path='' as $$
  select app_private.system_config_base_valid(p_values - array['shipping_vnd','smtp_secret_reference','vnpay_secret_reference','company_email'])
    and (not (p_values ? 'shipping_vnd') or (jsonb_typeof(p_values->'shipping_vnd')='number' and
         (p_values->>'shipping_vnd') ~ '^(0|[1-9][0-9]{0,9})$'))
    and (not (p_values ? 'company_email') or jsonb_typeof(p_values->'company_email')='null' or (jsonb_typeof(p_values->'company_email')='string'
         and char_length(p_values->>'company_email')<=254 and (p_values->>'company_email') ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'))
    and (not (p_values ? 'smtp_secret_reference') or coalesce((p_values->>'smtp_secret_reference') ~ '^WEAVELINK_SMTP_REF_[A-Z][A-Z0-9_]{0,39}$',false))
    and (not (p_values ? 'vnpay_secret_reference') or coalesce((p_values->>'vnpay_secret_reference') ~ '^WEAVELINK_VNPAY_REF_[A-Z][A-Z0-9_]{0,39}$',false))
$$;

-- The email key is left out until a System Admin sets it; the Storefront then keeps its built-in address.
create or replace function app_private.public_company_contacts() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('phone', typed_values->'company_phone', 'address', typed_values->'company_address')
    || case when typed_values ? 'company_email' then jsonb_build_object('email', typed_values->'company_email') else '{}'::jsonb end
  from app_private.system_configs order by version desc limit 1
$$;

-- The Contact page already showed Dony's current workshop, hotline and email while the configuration still held its first
-- values. Move those over once, only if nobody has edited them.
insert into app_private.system_configs(version, typed_values)
select c.version + 1, c.typed_values || jsonb_build_object('company_phone', '+84902977756', 'company_email', 'dongphuc@dony.vn',
  'company_address', 'F5/2B Liên Ấp 2-6, Vĩnh Lộc, Bình Chánh, Ho Chi Minh City')
from (select version, typed_values from app_private.system_configs order by version desc limit 1) c
where c.typed_values->>'company_phone' = '+84901893234'
  and c.typed_values->>'company_address' = 'C2/1F Quách Điêu, Vĩnh Lộc A, Bình Chánh, Ho Chi Minh City';
