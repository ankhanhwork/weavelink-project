-- Staff plan 1.1 (MFG-08 BR-001 one open lead per Customer; MFG-05 S24 submission; S27 Lead In / Unclassified).
-- Every DesignRequest is linked once to a lead of its own Customer: the open lead when one exists, otherwise a new
-- Lead In lead that stays Unclassified until Sales Admin classifies it. A request never moves to another lead, so a
-- closed lead's requests never appear in the Customer's next lead.

alter table app_private.design_requests add column consultation_id uuid references app_private.sales_consultations(consultation_id);
create index design_requests_consultation on app_private.design_requests(consultation_id);

create function app_private.link_design_request_lead() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_lead uuid;
begin
  if new.consultation_id is null then
    -- Serialize per Customer so two simultaneous submissions cannot both create a lead.
    perform pg_advisory_xact_lock(hashtextextended('lead:' || new.customer_id::text, 0));
    select consultation_id into v_lead from app_private.sales_consultations
      where customer_id = new.customer_id and pipeline_stage not in ('CLOSED_WON', 'CLOSED_LOST');
    if v_lead is null then
      insert into app_private.sales_consultations(customer_id, pipeline_stage) values (new.customer_id, 'LEAD_IN')
        returning consultation_id into v_lead;
    end if;
    new.consultation_id := v_lead;
  elsif not exists (select 1 from app_private.sales_consultations where consultation_id = new.consultation_id and customer_id = new.customer_id) then
    raise exception 'REQUEST_LEAD_MISMATCH' using errcode = '23514';
  end if;
  return new;
end $$;
revoke all on function app_private.link_design_request_lead() from public, anon, authenticated, service_role;
create trigger design_request_lead_link before insert on app_private.design_requests
  for each row execute function app_private.link_design_request_lead();

-- The existing snapshot guard also makes the lead link set-once (null may be filled once, never changed).
create or replace function app_private.design_request_snapshot_guard_lead() returns trigger
language plpgsql set search_path = '' as $$
begin
  if old.consultation_id is not null and new.consultation_id is distinct from old.consultation_id then
    raise exception 'IMMUTABLE_REQUEST_LEAD' using errcode = '23514';
  end if;
  return new;
end $$;
create trigger design_request_lead_immutable before update of consultation_id on app_private.design_requests
  for each row execute function app_private.design_request_snapshot_guard_lead();

-- Backfill: link each request to its Customer's open lead. Requests whose Customer has no open lead are left null
-- and reported (none on 2026-11-27: 6 requests, one Customer, one open lead).
update app_private.design_requests r set consultation_id = c.consultation_id, version = r.version + 1
from app_private.sales_consultations c
where r.consultation_id is null and c.customer_id = r.customer_id and c.pipeline_stage not in ('CLOSED_WON', 'CLOSED_LOST');
