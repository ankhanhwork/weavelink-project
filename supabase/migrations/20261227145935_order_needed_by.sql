-- The date the Customer needs the garments, asked on the order form. Null for orders placed before it was asked.
alter table app_private.orders add column needed_by date;
