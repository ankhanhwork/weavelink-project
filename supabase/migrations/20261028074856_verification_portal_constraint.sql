-- CHECK expressions accept NULL; verification is always bound to Customer.
alter table app_private.one_time_tokens add constraint verification_requires_customer_portal
  check (purpose <> 'EmailVerification' or portal is not distinct from 'Customer');
