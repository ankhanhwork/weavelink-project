alter table app_private.order_quotes add column design_fee_vnd bigint not null default 0 check(design_fee_vnd between 0 and 9999999999);
alter table app_private.orders drop constraint orders_check;
alter table app_private.orders drop constraint orders_design_fee_vnd_check;
alter table app_private.orders add constraint orders_total_with_design_fee_check check(total_vnd=merchandise_subtotal_vnd+shipping_vnd+tax_vnd+design_fee_vnd);
alter table app_private.orders add constraint orders_design_fee_nonnegative check(design_fee_vnd between 0 and 9999999999);
