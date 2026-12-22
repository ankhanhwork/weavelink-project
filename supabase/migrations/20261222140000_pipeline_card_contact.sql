-- A card names the person to call under the customer name: the account holder and, when an order gave one, their position.
do $$
declare def text; patched text;
begin
  def := pg_get_functiondef('app_private.sales_case_cards(uuid,text,uuid,boolean)'::regprocedure);
  patched := replace(def, $a$'email',coalesce($a$, $b$'contact_name',u.full_name,
   'contact_title',(select p.signer_position from app_private.orders p where p.customer_id=u.user_id and nullif(btrim(p.signer_position),'') is not null order by p.created_at desc limit 1),
   'email',coalesce($b$);
  if patched = def then raise exception 'email anchor not found'; end if;
  execute patched;
end $$;
