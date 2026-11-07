create table app_private.sales_notes(
 note_id uuid primary key default gen_random_uuid(),consultation_id uuid not null references app_private.sales_consultations,
 author_staff_id uuid not null references app_private.staff_accounts,body text not null check(char_length(btrim(body)) between 1 and 5000),
 pinned boolean not null default false,created_at timestamptz not null default now()
);
create table app_private.sales_admin_reviews(
 review_id uuid primary key default gen_random_uuid(),consultation_id uuid not null references app_private.sales_consultations,
 requested_by uuid not null references app_private.staff_accounts,request_type text not null check(request_type in ('CommittedDueDateChange','Other')),
 details text not null check(char_length(btrim(details)) between 1 and 5000),status text not null default 'Pending' check(status in ('Pending','Approved','Rejected')),
 decision_by uuid references app_private.staff_accounts,decision_note text,created_at timestamptz not null default now(),decided_at timestamptz,
 check((status='Pending' and decision_by is null and decided_at is null) or (status<>'Pending' and decision_by is not null and decided_at is not null)),
 check(status<>'Rejected' or nullif(btrim(decision_note),'') is not null)
);
alter table app_private.sales_notes enable row level security;
alter table app_private.sales_admin_reviews enable row level security;
revoke all on app_private.sales_notes,app_private.sales_admin_reviews from public,anon,authenticated,service_role;
grant select on app_private.sales_notes,app_private.sales_admin_reviews to weavelink_sales;
create policy sales_note_scope on app_private.sales_notes for select to weavelink_sales using(current_setting('app.sales_role',true)='SalesAdmin' or exists(select 1 from app_private.sales_consultations c where c.consultation_id=sales_notes.consultation_id and c.owner_staff_id=author_staff_id and author_staff_id=(select staff_account_id from app_private.staff_accounts where user_id=nullif(current_setting('app.sales_actor',true),'')::uuid and role='Sales' and status='Active')));
create policy sales_review_scope on app_private.sales_admin_reviews for select to weavelink_sales using(current_setting('app.sales_role',true)='SalesAdmin' or exists(select 1 from app_private.sales_consultations c where c.consultation_id=sales_admin_reviews.consultation_id and c.owner_staff_id=requested_by and requested_by=(select staff_account_id from app_private.staff_accounts where user_id=nullif(current_setting('app.sales_actor',true),'')::uuid and role='Sales' and status='Active')));
