-- MFG-06 BR-008 / MFG-09: an accepted Complex design fee is a separate, non-discountable line inside contract_total_vnd.
-- The R4 MVP check (design_fee_vnd = 0) predates assessed design service and blocked every fee-bearing contract.
-- Idempotent with the parallel T3-12 fix (20261110170000), which may already have replaced the R4 check.
alter table app_private.order_contracts drop constraint if exists order_contracts_design_fee_vnd_check;
alter table app_private.order_contracts drop constraint if exists order_contracts_design_fee_nonnegative;
alter table app_private.order_contracts add constraint order_contracts_design_fee_vnd_check
  check(design_fee_vnd between 0 and 9999999999 and design_fee_vnd <= contract_total_vnd);
