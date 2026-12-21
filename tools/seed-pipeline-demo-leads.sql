-- Synthetic Sales Pipeline leads so every board column has cards for a demo (owner request 2026-12-21).
-- Names, companies, phones and ".invalid" emails are invented; the accounts have no password and cannot sign in.
-- Safe to run again: a customer whose email already exists is skipped.
do $seed$
declare
  rec jsonb; req jsonb; uid uuid; cid uuid; owner_staff uuid; owner_user uuid; admin_staff uuid; admin_user uuid;
  pv uuid[]; pr uuid[]; p int; n int := 0; made int := 0;
begin
  select s.staff_account_id, s.user_id into admin_staff, admin_user from app_private.staff_accounts s
    join app_private.users u on u.user_id = s.user_id where u.full_name = 'Đinh An Khánh' and 'SalesAdmin' = any(s.roles);
  select array_agg(x.product_version_id order by x.name), array_agg(x.product_id order by x.name) into pv, pr from (
    select distinct on (p.product_id) p.product_id, v.product_version_id, v.name from app_private.products p
    join app_private.product_versions v on v.product_id = p.product_id
    where p.status = 'Published' and v.name not ilike '%demo%' order by p.product_id, v.created_at desc) x;
  perform set_config('app.stage_actor', admin_staff::text, true);

  for rec in select * from jsonb_array_elements($j$[
   {"name":"Lê Hoàng Nam","email":"lehoangnam@minhphatlogistics.invalid","phone":"0908214377","company":"Minh Phát Logistics","model":"BusinessBuyer","stage":"LEAD_IN","summary":"400 polo shirts for warehouse staff","product":"Áo polo cổ bẻ","qty":400,"wait_h":50,"requests":[{"s":"Submitted"}]},
   {"name":"Trần Mỹ Linh","email":"tranmylinh@hoasendental.invalid","phone":"0912553081","company":"Hoa Sen Dental Clinic","model":"BusinessBuyer","stage":"LEAD_IN","summary":"60 scrub sets in two colours","product":"Áo sơ mi tay ngắn","qty":60,"wait_h":26,"requests":[{"s":"Submitted"}]},
   {"name":"Vũ Đức Tài","email":"vuductai@ankhangconstruction.invalid","phone":"0903118642","company":"An Khang Construction","model":"BusinessBuyer","stage":"LEAD_IN","summary":"180 workshop jackets with reflective tape","product":"Áo bảo hộ lao động","qty":180,"wait_h":5,"requests":[{"s":"Submitted"}]},
   {"name":"Ngô Thị Hạnh","email":"ngothihanh@tanphupharma.invalid","phone":"0935772410","company":"Tân Phú Pharma","model":"BusinessBuyer","stage":"ASSIGNED","owner":"Hoàng Gia Huy","summary":"220 office shirts, men and women cuts","product":"Áo sơ mi tay dài","qty":220,"wait_h":30,"requests":[{"s":"Assigned","d":6}]},
   {"name":"Phan Quốc Bảo","email":"phanquocbao@greenleafhotel.invalid","phone":"0977204915","company":"GreenLeaf Hotel","model":"BusinessBuyer","stage":"ASSIGNED","owner":"Trần Gia Bình","summary":"90 housekeeping uniforms","product":"Áo khoác đồng phục","qty":90,"wait_h":18,"requests":[{"s":"Assigned","d":7}]},
   {"name":"Bùi Minh Châu","email":"buiminhchau@runclub.invalid","phone":"0961442078","model":"Individual","stage":"ASSIGNED","owner":"Trần Gia Bình","summary":"12 team shirts for a running club","product":"Áo thể thao","qty":12,"wait_h":8,"requests":[{"s":"Assigned","d":9}]},
   {"name":"Đỗ Mai Linh","email":"domailinh@linhbakery.invalid","phone":"0903881118","company":"Linh Bakery","model":"BusinessBuyer","stage":"CONTACTED","owner":"Trần Minh Khoa","summary":"40 aprons and T-shirts for a new branch","product":"Tạp dề","qty":40,"wait_h":72,"requests":[{"s":"Assigned","d":5}]},
   {"name":"Châu Ngọc Diệp","email":"chaungocdiep@hungthinhfinance.invalid","phone":"0912330530","company":"Hưng Thịnh Finance","model":"BusinessBuyer","stage":"CONTACTED","owner":"Đinh An Khánh","summary":"150 office shirts before year-end","product":"Áo sơ mi tay dài","qty":150,"wait_h":40,"requests":[{"s":"UnderReview"}]},
   {"name":"Phạm Thu Trang","email":"phamthutrang@abccoffee.invalid","phone":"0909412776","company":"ABC Coffee","model":"BusinessBuyer","stage":"DESIGN_CONSULTATION","owner":"Đinh An Khánh","source":"DonySupportRequired","summary":"300 garment-dyed T-shirts with front logo","product":"Áo thun cổ tròn tay ngắn","qty":300,"wait_h":96,"requests":[{"s":"Assigned","d":-1},{"s":"Assigned","d":4}]},
   {"name":"Kiều Văn Sơn","email":"kieuvanson@dongaprint.invalid","phone":"0986110342","company":"Đông Á Print House","model":"BusinessBuyer","stage":"DESIGN_CONSULTATION","owner":"Trần Gia Bình","source":"DonySupportRequired","summary":"120 workshop jackets, embroidered logo","product":"Áo khoác đồng phục","qty":120,"wait_h":60,"requests":[{"s":"InProgress","d":3}]},
   {"name":"Nguyễn Hữu Phước","email":"nguyenhuuphuoc@lotusresort.invalid","phone":"0918405227","company":"Lotus Resort","model":"BusinessBuyer","stage":"DESIGN_CONSULTATION","owner":"Hoàng Gia Huy","source":"CustomerProvided","summary":"180 classic polos with own logo file","product":"Áo polo cổ trụ","qty":180,"wait_h":120,"requests":[{"s":"Assigned","d":5},{"s":"Assigned"},{"s":"Delivered"}]},
   {"name":"Hồ Ngọc Yến","email":"hongocyen@saigondental.invalid","phone":"0907664159","company":"Saigon Dental Group","model":"BusinessBuyer","stage":"PROPOSAL_QUOTATION","owner":"Trần Minh Khoa","source":"CustomerProvided","ready":true,"summary":"240 scrub sets, delivery before 15 January","product":"Áo sơ mi tay ngắn","qty":240,"wait_h":28,"requests":[{"s":"Delivered"}]},
   {"name":"Mai Anh Tuấn","email":"maianhtuan@kimlonghotel.invalid","phone":"0913208776","company":"Kim Long Hotel","model":"BusinessBuyer","stage":"PROPOSAL_QUOTATION","owner":"Đinh An Khánh","source":"DonySupportRequired","ready":true,"summary":"320 front-office uniforms","product":"Áo khoác đồng phục","qty":320,"wait_h":52,"requests":[{"s":"Delivered"}]},
   {"name":"La Thị Kim","email":"lathikim@baochauspa.invalid","phone":"0902771305","company":"Bảo Châu Spa","model":"BusinessBuyer","stage":"CLOSED_LOST","owner":"Hoàng Gia Huy","lost":"BelowMOQ","summary":"35 spa uniforms","product":"Áo sơ mi tay ngắn","qty":35,"wait_h":0,"requests":[{"s":"Rejected"}]},
   {"name":"Đặng Quốc Việt","email":"dangquocviet@vietlongprinting.invalid","phone":"0938116204","model":"Individual","stage":"CLOSED_LOST","owner":"Trần Minh Khoa","lost":"NoResponse","summary":"20 football club jerseys","product":"Áo thể thao","qty":20,"wait_h":0,"requests":[{"s":"Rejected"}]}
  ]$j$::jsonb) loop
    if exists (select 1 from app_private.users where email = rec->>'email') then continue; end if;
    uid := gen_random_uuid();
    insert into app_private.users(user_id, email, full_name, customer_capability, verified_at, active)
      values (uid, rec->>'email', rec->>'name', true, now(), true);
    owner_staff := null; owner_user := null;
    if rec ? 'owner' then
      select s.staff_account_id, s.user_id into owner_staff, owner_user from app_private.staff_accounts s
        join app_private.users u on u.user_id = s.user_id where u.full_name = rec->>'owner' and 'Sales' = any(s.roles) and s.status = 'Active';
    end if;
    select i into p from generate_subscripts(pv, 1) i
      where (select v.name from app_private.product_versions v where v.product_version_id = pv[i]) = rec->>'product' limit 1;
    n := 0;
    for req in select * from jsonb_array_elements(rec->'requests') loop
      n := n + 1;
      insert into app_private.design_requests(customer_id, product_id, product_version_id, requirements, requested_deadline, buyer_type,
        estimated_quantity, contact_phone, contact_email, company_name, preferred_contact_time, state, complexity, rationale, fee_vnd,
        assignee_staff_id, committed_due_at, rejection_reason)
      values (uid, pr[p], pv[p], rec->>'summary' || case when n > 1 then ' (variant ' || n || ')' else '' end, (now() at time zone 'Asia/Ho_Chi_Minh')::date + 14,
        rec->>'model', (rec->>'qty')::int, rec->>'phone', rec->>'email', case when rec->>'model' = 'BusinessBuyer' then rec->>'company' end,
        'Anytime', req->>'s',
        case when req->>'s' in ('Submitted','UnderReview') then null else 'Simple' end,
        case when req->>'s' in ('Submitted','UnderReview') then null else 'Standard print on a stock garment' end,
        case when req->>'s' in ('Submitted','UnderReview') then null else 0 end,
        case when req->>'s' in ('Assigned','InProgress','Delivered') then owner_staff end,
        case when req ? 'd' then now() + ((req->>'d')::int * interval '1 day') end,
        case when req->>'s' = 'Rejected' then 'Below the minimum order quantity' end);
    end loop;
    select consultation_id into cid from app_private.sales_consultations where customer_id = uid and pipeline_stage not in ('CLOSED_WON','CLOSED_LOST');
    if rec->>'stage' <> 'LEAD_IN' then
      update app_private.sales_consultations set customer_model = rec->>'model', owner_staff_id = owner_staff, pipeline_stage = rec->>'stage',
        requirement_summary = rec->>'summary', product_interest = rec->>'product', estimated_quantity = (rec->>'qty')::int,
        requested_deadline = (now() at time zone 'Asia/Ho_Chi_Minh')::date + 14, design_source = rec->>'source',
        design_readiness = case when (rec->>'ready')::boolean is true then 'ReadyForQuotation' else 'NotReady' end,
        lost_reason = rec->>'lost', version = version + 1, updated_at = now()
      where consultation_id = cid;
      insert into app_private.customer_assignments(customer_id, sales_user_id, assigned_by_user_id) values (uid, owner_user, admin_user);
      insert into app_private.sales_assignment_history(consultation_id, staff_account_id, assigned_by) values (cid, owner_staff, admin_staff);
    else
      update app_private.sales_consultations set requirement_summary = rec->>'summary', product_interest = rec->>'product',
        estimated_quantity = (rec->>'qty')::int, requested_deadline = (now() at time zone 'Asia/Ho_Chi_Minh')::date + 14,
        updated_at = now() where consultation_id = cid;
    end if;
    -- How long the lead has sat in its stage (closed leads stay "today" so they show in the default view).
    update app_private.sales_consultations set stage_entered_at = now() - ((rec->>'wait_h')::int * interval '1 hour') where consultation_id = cid;
    made := made + 1;
  end loop;
  raise notice 'demo leads created: %', made;
end
$seed$;
