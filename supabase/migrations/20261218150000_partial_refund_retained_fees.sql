-- A cancellation approved after a deposit keeps the design and sample fees out of the refund (MFG-06 owner decision 2026-12-18),
-- so a refund may now be smaller than the captured payment, never larger and never below 1 VND.
create or replace function app_private.order_refund_guard() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op='INSERT' then
    if not exists(select 1 from app_private.payment_attempts p join app_private.orders o on o.order_id=p.order_id
      where p.payment_attempt_id=new.payment_attempt_id and p.order_id=new.order_id and p.status='Succeeded'
        and new.amount_vnd between 1 and p.amount_vnd and o.status='Cancelled') then
      raise exception 'REFUND_NOT_ELIGIBLE' using errcode='23514';
    end if;
  elsif old.status<>'Pending' then
    raise exception 'REFUND_ALREADY_SETTLED' using errcode='23514';
  end if;
  return new;
end $$;
