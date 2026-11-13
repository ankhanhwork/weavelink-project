-- MFG-12 S49 configuration and S50 log viewer, reopened by the owner on 2026-11-11 (§50 superseded for these parts).
-- Backup/restore (FR-003..005, BR-002..004) stays unavailable: the current Supabase plan has no point-in-time recovery,
-- and the plan forbids placeholder backup controls. Secrets stay in environment variables (status only, never values).
create function app_private.system_config_valid(p_values jsonb) returns boolean
language sql immutable set search_path = '' as $$
  select jsonb_typeof(p_values) = 'object'
    and (select array_agg(k order by k) from jsonb_object_keys(p_values) k) = array['company_address','company_phone','design_service_fee_vnd']
    and jsonb_typeof(p_values->'design_service_fee_vnd') = 'number'
    and (p_values->>'design_service_fee_vnd') ~ '^[1-9][0-9]{0,9}$'
    and (jsonb_typeof(p_values->'company_phone') = 'null' or (p_values->>'company_phone') ~ '^\+?[0-9]{8,15}$')
    and (jsonb_typeof(p_values->'company_address') = 'null' or (jsonb_typeof(p_values->'company_address') = 'string'
      and char_length(p_values->>'company_address') between 1 and 250 and p_values->>'company_address' = btrim(p_values->>'company_address')))
$$;

-- BR-005: each save is a complete validated version; the newest version is active and earlier ones remain auditable.
create table app_private.system_configs (
  version integer primary key check (version > 0),
  config_id uuid not null unique default gen_random_uuid(),
  typed_values jsonb not null check (app_private.system_config_valid(typed_values)),
  activated_at timestamptz not null default now(),
  actor_id uuid references app_private.users(user_id)
);
alter table app_private.system_configs enable row level security;
revoke all on app_private.system_configs from public, anon, authenticated, service_role;
-- Version 1 keeps today's behaviour: S49 default fee and the contact details already published on the Storefront.
insert into app_private.system_configs(version, typed_values)
values (1, jsonb_build_object('design_service_fee_vnd', 200000, 'company_phone', '+84901893234',
  'company_address', 'C2/1F Quách Điêu, Vĩnh Lộc A, Bình Chánh, Ho Chi Minh City'));

create function app_private.system_config_active() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('version', c.version, 'values', c.typed_values, 'activated_at', c.activated_at,
    'activated_by', u.full_name) from app_private.system_configs c left join app_private.users u on u.user_id = c.actor_id
  order by c.version desc limit 1
$$;

create function app_private.system_config_read(p_actor uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform app_private.staff_admin_actor(p_actor);
  return app_private.system_config_active();
end $$;

-- FR-007/FR-008: allowlisted complete patch, expected version, audit, then in-app notices with key names only.
create function app_private.system_config_save(p_actor uuid, p_expected integer, p_values jsonb, p_request text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare cur app_private.system_configs; next_version integer; changed text[]; cfg uuid; event_id uuid;
begin
  perform app_private.staff_admin_actor(p_actor);
  perform pg_advisory_xact_lock(hashtextextended('system_configs', 0));
  select * into cur from app_private.system_configs order by version desc limit 1;
  if cur.version <> p_expected then raise exception 'VERSION_CONFLICT' using errcode = 'WL409'; end if;
  if not app_private.system_config_valid(p_values) then raise exception 'INVALID_INPUT' using errcode = 'WL422'; end if;
  select coalesce(array_agg(k order by k), '{}') into changed from jsonb_object_keys(p_values) k where p_values->k is distinct from cur.typed_values->k;
  if cardinality(changed) = 0 then return app_private.system_config_active(); end if;
  next_version := cur.version + 1;
  insert into app_private.system_configs(version, typed_values, actor_id) values (next_version, p_values, p_actor) returning config_id into cfg;
  insert into app_private.audit_events(actor_id, target_type, target_id, action, outcome, severity, request_id, redacted_details_json)
    values (p_actor, 'SystemConfig', cfg, 'ConfigUpdate', 'Succeeded', 'INFO', p_request, jsonb_build_object('version', next_version, 'keys', to_jsonb(changed)));
  insert into app_private.outbox_events(source_module, source_entity_type, source_entity_id, event_type, payload_json)
    values ('MFG-12', 'SystemConfig', cfg, 'SystemConfigActivated', jsonb_build_object('version', next_version, 'keys', to_jsonb(changed)))
    returning outbox_event_id into event_id;
  insert into app_private.notifications(recipient_user_id, source_event_id, type, title, body, target_route)
    select s.user_id, event_id, 'SystemConfigActivated', 'System configuration updated',
      format('Version %s changed: %s.', next_version, array_to_string(changed, ', ')), null
    from app_private.staff_accounts s join app_private.users u on u.user_id = s.user_id
    where s.status = 'Active' and s.role in ('SystemAdmin','SalesAdmin') and u.active and u.closed_at is null;
  return app_private.system_config_active();
end $$;

-- Narrow read paths for the consumers: Storefront contact details and the Sales Admin assessment prompt.
create function app_private.public_company_contacts() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('phone', typed_values->'company_phone', 'address', typed_values->'company_address')
  from app_private.system_configs order by version desc limit 1
$$;
create function app_private.suggested_design_fee() returns bigint
language sql stable security definer set search_path = '' as $$
  select (typed_values->>'design_service_fee_vnd')::bigint from app_private.system_configs order by version desc limit 1
$$;

-- FR-001/FR-002 and BR-001: redacted, append-only events within 365 days; allowlisted filters and text fields only.
create function app_private.audit_search(p_actor uuid, p_severity text, p_action text, p_outcome text, p_target_type text, p_target_id uuid,
  p_query text, p_from timestamptz, p_to timestamptz, p_page integer, p_page_size integer) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare result jsonb; floor_at timestamptz := now() - interval '365 days';
begin
  perform app_private.staff_admin_actor(p_actor);
  if p_from > p_to or p_page < 1 or p_page_size not between 1 and 100 then raise exception 'INVALID_INPUT' using errcode = 'WL422'; end if;
  with matched as (
    select e.*, u.full_name actor_name, u.email actor_email from app_private.audit_events e left join app_private.users u on u.user_id = e.actor_id
     where e.occurred_at >= greatest(p_from, floor_at) and e.occurred_at <= p_to
       and (p_severity is null or e.severity = p_severity) and (p_action is null or e.action = p_action)
       and (p_outcome is null or e.outcome = p_outcome) and (p_target_type is null or e.target_type = p_target_type)
       and (p_target_id is null or e.target_id = p_target_id)
       and (p_query is null or e.action ilike '%' || p_query || '%' or e.target_type ilike '%' || p_query || '%' or e.request_id ilike '%' || p_query || '%'
         or u.email ilike '%' || p_query || '%' or u.full_name ilike '%' || p_query || '%' or e.buyer_organization_context ilike '%' || p_query || '%'))
  select jsonb_build_object('total', (select count(*) from matched), 'page', p_page, 'page_size', p_page_size,
    'events', coalesce((select jsonb_agg(jsonb_build_object('audit_event_id', m.audit_event_id, 'occurred_at', m.occurred_at, 'severity', m.severity,
        'action', m.action, 'outcome', m.outcome, 'target_type', m.target_type, 'target_id', m.target_id, 'request_id', m.request_id,
        'buyer_organization_context', m.buyer_organization_context, 'actor_name', m.actor_name, 'actor_email', m.actor_email,
        'details', m.redacted_details_json) order by m.occurred_at desc, m.audit_event_id)
      from (select * from matched order by occurred_at desc, audit_event_id limit p_page_size offset (p_page - 1) * p_page_size) m), '[]'::jsonb),
    'actions', coalesce((select jsonb_agg(distinct a.action) from app_private.audit_events a where a.occurred_at >= floor_at), '[]'::jsonb))
  into result;
  return result;
end $$;

revoke all on function app_private.system_config_valid(jsonb), app_private.system_config_active(), app_private.system_config_read(uuid),
  app_private.system_config_save(uuid,integer,jsonb,text), app_private.public_company_contacts(), app_private.suggested_design_fee(),
  app_private.audit_search(uuid,text,text,text,text,uuid,text,timestamptz,timestamptz,integer,integer) from public, anon, authenticated, service_role;
grant execute on function app_private.system_config_read(uuid), app_private.system_config_save(uuid,integer,jsonb,text),
  app_private.audit_search(uuid,text,text,text,text,uuid,text,timestamptz,timestamptz,integer,integer) to weavelink_auth;
grant execute on function app_private.public_company_contacts() to weavelink_catalog;
grant execute on function app_private.suggested_design_fee() to weavelink_design_admin;
