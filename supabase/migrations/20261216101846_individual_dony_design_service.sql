-- Recovered from weavelink-database (applied 2026-12-16): Individual leads may choose Dony design support like Business Buyers.
do $$
declare
  fn regprocedure;
  def text;
  patched text;
begin
  select p.oid::regprocedure into fn from pg_proc p join pg_namespace n on n.oid=p.pronamespace
   where n.nspname='app_private' and p.proname='sales_advance';
  def := pg_get_functiondef(fn);
  patched := replace(def, $q$c.customer_model in ('ResellerShop','Individual') and$q$, $q$c.customer_model='ResellerShop' and$q$);
  if patched = def then raise exception 'sales_advance design-source rule not found'; end if;
  execute patched;
end $$;
