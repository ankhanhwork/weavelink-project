-- R6-3 (MFG-09 FR-001/002/006/007, BR-001/002/003; S43–S45, S39).
-- Dony-owned contract templates. Every save is a new immutable version; publishing points the template at one version
-- for new contracts; archiving blocks new use while contracts keep the exact version they were generated from.

create table app_private.contract_templates (
  template_id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 120),
  status text not null default 'Draft' check (status in ('Draft', 'Active', 'Archived')),
  latest_version integer not null default 1 check (latest_version > 0),
  active_version integer check (active_version is null or active_version between 1 and latest_version),
  version integer not null default 1 check (version > 0),
  created_by_user_id uuid references app_private.users(user_id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz,
  archived_at timestamptz,
  check ((status = 'Active') = (active_version is not null and archived_at is null)),
  check ((status = 'Archived') = (archived_at is not null))
);
create unique index contract_templates_name_key on app_private.contract_templates (lower(btrim(name)));

create table app_private.contract_template_versions (
  template_id uuid not null references app_private.contract_templates(template_id),
  version integer not null check (version > 0),
  name text not null check (char_length(btrim(name)) between 1 and 120),
  body text not null check (char_length(body) between 1 and 8000),
  created_by_user_id uuid references app_private.users(user_id),
  created_at timestamptz not null default now(),
  primary key (template_id, version)
);

-- A contract records the exact template version it was rendered from (legacy fixed-template rows stay null).
alter table app_private.order_contracts add column template_id uuid, add column template_version integer,
  add constraint order_contracts_template_version_fkey foreign key (template_id, template_version) references app_private.contract_template_versions(template_id, version),
  add constraint order_contracts_template_pair check ((template_id is null) = (template_version is null));

alter table app_private.contract_templates enable row level security;
alter table app_private.contract_template_versions enable row level security;
-- Versions are insert-only; template rows change only status/pointers. Nothing is ever deleted.
grant select, insert, update on app_private.contract_templates to weavelink_orders;
grant select, insert on app_private.contract_template_versions to weavelink_orders;
create policy contract_templates_sales_admin on app_private.contract_templates to weavelink_orders
  using (current_setting('app.order_role', true) = 'SalesAdmin') with check (current_setting('app.order_role', true) = 'SalesAdmin');
create policy contract_template_versions_sales_admin on app_private.contract_template_versions to weavelink_orders
  using (current_setting('app.order_role', true) = 'SalesAdmin')
  with check (current_setting('app.order_role', true) = 'SalesAdmin' and created_by_user_id = nullif(current_setting('app.order_actor', true), '')::uuid);

-- The existing fixed classroom template becomes the first Active template so generation keeps working.
with t as (
  insert into app_private.contract_templates (name, status, latest_version, active_version, published_at)
  values ('Hợp đồng đặt may tiêu chuẩn', 'Active', 1, 1, now()) returning template_id, name
)
insert into app_private.contract_template_versions (template_id, version, name, body)
select template_id, 1, name, $body$Hợp đồng này áp dụng cho đơn {{order.id}} giữa Dony và {{buyer.legal_name}} ({{buyer.type}}, mã số thuế {{buyer.tax_id}}).
Sản phẩm: {{product.name}}, may theo thiết kế {{order.design_version_id}} và mẫu vật đã được khách duyệt {{order.approved_sample_id}}.
Tổng giá trị hợp đồng {{order.total_vnd}}, trong đó phí dịch vụ thiết kế {{order.design_fee_vnd}}.
Tạm ứng {{order.deposit_percent}} là {{order.deposit_due_vnd}}, thanh toán sau khi ký hợp đồng. Số còn lại: {{order.balance_due_rule}}.
Hàng được giao tới: {{shipping_address}}.
Người xác nhận hợp đồng: {{customer.full_name}}.$body$
from t;
