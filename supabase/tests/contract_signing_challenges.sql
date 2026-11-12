-- R6-4 signing challenges. Rollback-only; borrows any contract with its owning Customer and one other user.
begin;
do $$
declare c record; other uuid; id uuid;
begin
  select ct.contract_id,ct.version,ct.content_sha256,o.customer_id into c from app_private.order_contracts ct join app_private.orders o using(order_id) limit 1;
  if not found then raise exception 'Fixture missing: no contract'; end if;
  select user_id into other from app_private.users where user_id<>c.customer_id limit 1;
  perform set_config('app.order_actor',c.customer_id::text,true); perform set_config('app.order_role','',true);
  set local role weavelink_orders;
  insert into app_private.contract_signing_challenges(user_id,contract_id,contract_version,content_sha256,challenge_sha256,reauthenticated_at,expires_at)
    values(c.customer_id,c.contract_id,c.version,c.content_sha256,repeat('a',64),now(),now()+interval '10 minutes') returning challenge_id into id;
  begin insert into app_private.contract_signing_challenges(user_id,contract_id,contract_version,content_sha256,challenge_sha256,reauthenticated_at,expires_at)
    values(c.customer_id,c.contract_id,c.version,c.content_sha256,repeat('b',64),now()-interval '6 minutes',now()+interval '10 minutes'); raise exception 'Reauthentication older than 5 minutes must be rejected';
  exception when check_violation then null; end;
  begin insert into app_private.contract_signing_challenges(user_id,contract_id,contract_version,content_sha256,challenge_sha256,reauthenticated_at,expires_at)
    values(c.customer_id,c.contract_id,c.version,c.content_sha256,repeat('c',64),now(),now()+interval '1 hour'); raise exception 'Lifetime must be exactly 10 minutes';
  exception when check_violation then null; end;
  begin insert into app_private.contract_signing_challenges(user_id,contract_id,contract_version,content_sha256,challenge_sha256,reauthenticated_at,expires_at)
    values(c.customer_id,c.contract_id,c.version,c.content_sha256,repeat('a',64),now(),now()+interval '10 minutes'); raise exception 'Challenge hashes must be unique';
  exception when unique_violation then null; end;
  begin update app_private.contract_signing_challenges set expires_at=now()+interval '1 day' where challenge_id=id; raise exception 'Expiry must not change';
  exception when insufficient_privilege then null; end;
  update app_private.contract_signing_challenges set used_at=now() where challenge_id=id;
  begin delete from app_private.contract_signing_challenges; raise exception 'Challenges must not be deleted'; exception when insufficient_privilege then null; end;
  perform set_config('app.order_actor',other::text,true);
  if exists(select 1 from app_private.contract_signing_challenges where challenge_id=id) then raise exception 'Another user must not read the challenge'; end if;
  begin insert into app_private.contract_signing_challenges(user_id,contract_id,contract_version,content_sha256,challenge_sha256,reauthenticated_at,expires_at)
    values(other,c.contract_id,c.version,c.content_sha256,repeat('d',64),now(),now()+interval '10 minutes'); raise exception 'Only the contract owner may get a challenge';
  exception when insufficient_privilege then null; end;
  reset role;
end $$;
select 'PASS' result;
rollback;
