create or replace function app_private.guard_request_snapshot() returns trigger language plpgsql security invoker set search_path='' as $$
begin
  if current_user='weavelink_design' then
    if old.assignee_staff_id is not null or old.state not in ('Submitted','UnderReview','FeeProposed','Approved') then
      raise exception 'REQUEST_STATE_CONFLICT' using errcode='23514';
    end if;
    if new.state='Cancelled' then
      null;
    elsif old.state='FeeProposed' and old.complexity='Complex' and old.proposal_version is not null
      and new.state in ('Approved','Assigned') and new.complexity=old.complexity and new.rationale=old.rationale
      and new.fee_vnd=old.fee_vnd and new.proposal_version=old.proposal_version
      and new.rejection_reason is not distinct from old.rejection_reason
      and new.accepted_fee_version=old.proposal_version and new.accepted_fee_vnd=old.fee_vnd
      and ((new.state='Approved' and new.assignee_staff_id is null) or (new.state='Assigned' and new.assignee_staff_id is not null)) then
      null;
    else
      raise exception 'REQUEST_STATE_CONFLICT' using errcode='23514';
    end if;
  end if;
  if new.customer_id is distinct from old.customer_id or new.product_id is distinct from old.product_id or new.product_version_id is distinct from old.product_version_id
    or new.requirements is distinct from old.requirements or new.requested_deadline is distinct from old.requested_deadline
    or new.created_at is distinct from old.created_at or new.creation_tx is distinct from old.creation_tx or new.version<>old.version+1 then
    raise exception 'IMMUTABLE_REQUEST_SNAPSHOT' using errcode='23514';
  end if;
  return new;
end $$;
revoke all on function app_private.guard_request_snapshot() from public,anon,authenticated,service_role;
