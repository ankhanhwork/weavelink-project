-- Extend the versioned configuration without rewriting historical rows or prices.
alter function app_private.system_config_valid(jsonb) rename to system_config_base_valid;
create function app_private.system_config_valid(p_values jsonb) returns boolean
language sql immutable set search_path='' as $$
  select app_private.system_config_base_valid(p_values - array['shipping_vnd','smtp_secret_reference','vnpay_secret_reference'])
    and (not (p_values ? 'shipping_vnd') or (jsonb_typeof(p_values->'shipping_vnd')='number' and
         (p_values->>'shipping_vnd') ~ '^(0|[1-9][0-9]{0,9})$'))
    and (not (p_values ? 'smtp_secret_reference') or coalesce((p_values->>'smtp_secret_reference') ~ '^WEAVELINK_SMTP_REF_[A-Z][A-Z0-9_]{0,39}$',false))
    and (not (p_values ? 'vnpay_secret_reference') or coalesce((p_values->>'vnpay_secret_reference') ~ '^WEAVELINK_VNPAY_REF_[A-Z][A-Z0-9_]{0,39}$',false))
$$;
alter table app_private.system_configs drop constraint system_configs_typed_values_check,
  add constraint system_configs_typed_values_check check(app_private.system_config_valid(typed_values) is true);

alter table app_private.orders drop constraint orders_shipping_vnd_check,
  add constraint orders_shipping_vnd_check check(shipping_vnd >= 0);
alter table app_private.order_quotes drop constraint order_quotes_shipping_vnd_check,
  add constraint order_quotes_shipping_vnd_check check(shipping_vnd >= 0);

create function app_private.quote_shipping_vnd() returns bigint language sql stable security definer set search_path='' as $$
  select coalesce((typed_values->>'shipping_vnd')::bigint,30000) from app_private.system_configs order by version desc limit 1
$$;
revoke all on function app_private.quote_shipping_vnd() from public, anon, authenticated, service_role;
grant execute on function app_private.quote_shipping_vnd() to weavelink_orders;

create or replace function app_private.system_config_active() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('version', c.version, 'values', jsonb_build_object('shipping_vnd',30000) || (c.typed_values - array['smtp_secret_reference','vnpay_secret_reference']),
    'references', jsonb_build_object('smtp',c.typed_values ? 'smtp_secret_reference','vnpay',c.typed_values ? 'vnpay_secret_reference'), 'activated_at', c.activated_at,
    'activated_by', u.full_name) from app_private.system_configs c left join app_private.users u on u.user_id = c.actor_id
  order by c.version desc limit 1
$$;

create or replace function app_private.system_config_save(p_actor uuid, p_expected integer, p_values jsonb, p_request text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare cur app_private.system_configs; next_version integer; changed text[]; cfg uuid; event_id uuid;
begin
  perform app_private.staff_admin_actor(p_actor);
  perform pg_advisory_xact_lock(hashtextextended('system_configs', 0));
  select * into cur from app_private.system_configs order by version desc limit 1;
  if cur.version <> p_expected then raise exception 'VERSION_CONFLICT' using errcode = 'WL409'; end if;
  cur.typed_values := jsonb_build_object('shipping_vnd',30000) || cur.typed_values;
  -- Older clients omit the new keys. A null reference explicitly clears its binding.
  p_values := (cur.typed_values - array['design_service_fee_vnd','company_phone','company_address']) || p_values;
  if p_values->'smtp_secret_reference' = 'null'::jsonb then p_values := p_values-'smtp_secret_reference'; end if;
  if p_values->'vnpay_secret_reference' = 'null'::jsonb then p_values := p_values-'vnpay_secret_reference'; end if;
  if app_private.system_config_valid(p_values) is not true then raise exception 'INVALID_INPUT' using errcode = 'WL422'; end if;
  select coalesce(array_agg(k order by k), '{}') into changed from jsonb_object_keys(p_values || cur.typed_values) k where p_values->k is distinct from cur.typed_values->k;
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

-- Legacy free-text organization context cannot identify an organization reliably.
alter table app_private.audit_events add column buyer_organization_id uuid;
create function app_private.audit_search(p_actor uuid, p_severity text, p_action text, p_outcome text, p_target_type text, p_target_id uuid,
  p_query text, p_from timestamptz, p_to timestamptz, p_page integer, p_page_size integer, p_organization uuid) returns jsonb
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
       and (p_organization is null or e.buyer_organization_id = p_organization
            or (e.buyer_organization_id is null and lower(e.buyer_organization_context) = p_organization::text))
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
revoke all on function app_private.audit_search(uuid,text,text,text,text,uuid,text,timestamptz,timestamptz,integer,integer,uuid) from public,anon,authenticated,service_role;
grant execute on function app_private.audit_search(uuid,text,text,text,text,uuid,text,timestamptz,timestamptz,integer,integer,uuid) to weavelink_auth;
