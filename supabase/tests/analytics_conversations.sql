-- Run after the analytics_conversations migration. All fixtures roll back.
begin;
create temporary table actors on commit drop as select user_id, row_number() over (order by user_id) as n from app_private.users limit 2;
grant select on actors to weavelink_orders;
set local role weavelink_orders;
do $$
declare a uuid := (select user_id from actors where n=1); b uuid := (select user_id from actors where n=2); chat uuid := 'f1200000-0000-4000-8000-000000000001';
begin
  assert a is not null and b is not null, 'Two accounts are required';
  perform set_config('app.order_role','SalesAdmin',true), set_config('app.order_actor',a::text,true);
  insert into app_private.analytics_conversations(user_id,conversation_id,exchanges) values (a,chat,'[{"question":"Q"}]');
  assert (select count(*) from app_private.analytics_conversations where conversation_id=chat)=1, 'Owner cannot read the chat';
  begin
    insert into app_private.analytics_conversations(user_id,conversation_id,exchanges) values (b,chat,'[]');
    raise exception 'Wrote to another account';
  exception when insufficient_privilege then null; end;
  perform set_config('app.order_actor',b::text,true);
  assert (select count(*) from app_private.analytics_conversations where conversation_id=chat)=0, 'Another account read the chat';
  perform set_config('app.order_actor',a::text,true), set_config('app.order_role','Sales',true);
  assert (select count(*) from app_private.analytics_conversations where conversation_id=chat)=0, 'Sales read the chat';
end $$;
rollback;
