-- The accepted Complex design fee is part of contract_total_vnd (MFG-06 BR-008); the contract snapshot must be able to carry it.
-- The earlier check(design_fee_vnd=0) made contract generation fail for every fee-bearing order.
alter table app_private.order_contracts drop constraint if exists order_contracts_design_fee_vnd_check;
alter table app_private.order_contracts add constraint order_contracts_design_fee_nonnegative check(design_fee_vnd between 0 and 9999999999);
