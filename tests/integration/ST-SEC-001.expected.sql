-- ST-SEC-001 reference data: who owns the demo Customer's lead and how many orders each Customer has. Read-only.
-- Run it just before the script and save the JSON row as expected.json.
select jsonb_build_object('computed_at', now(),
  'orders_a', (select count(*) from app_private.orders o join app_private.users u on u.user_id = o.customer_id where u.email = 'demo.user07@example.invalid'),
  'orders_b', (select count(*) from app_private.orders o join app_private.users u on u.user_id = o.customer_id where u.email = 'customer@dony.com'),
  'cases_a', (select count(*) from app_private.sales_case_records k join app_private.users u on u.user_id = k.customer_id where u.email = 'demo.user07@example.invalid'),
  'cases_b', (select count(*) from app_private.sales_case_records k join app_private.users u on u.user_id = k.customer_id where u.email = 'customer@dony.com'),
  'lead_a', (select jsonb_build_object('consultation_id', c.consultation_id, 'stage', c.pipeline_stage, 'version', c.version, 'owner_user_id', s.user_id)
             from app_private.sales_consultations c join app_private.users u on u.user_id = c.customer_id left join app_private.staff_accounts s on s.staff_account_id = c.owner_staff_id
             where u.email = 'demo.user07@example.invalid' and c.pipeline_stage not in ('CLOSED_WON', 'CLOSED_LOST'))) expected;
