-- Recovered from weavelink-database (applied 2026-12-16 by a teammate whose branch was abandoned) so the repo matches the live schema.
alter table app_private.orders drop constraint orders_buyer_type_check,
  add constraint orders_buyer_type_check check (buyer_type in ('BusinessBuyer','ResellerShop','Individual'));
alter table app_private.sales_consultations drop constraint sales_consultations_customer_model_check,
  add constraint sales_consultations_customer_model_check check (customer_model in ('BusinessBuyer','ResellerShop','Individual'));

alter table app_private.product_versions add column individual_min_quantity integer not null default 10,
  add constraint product_versions_individual_min_check check (individual_min_quantity >= 1 and (min_order_quantity is null or individual_min_quantity <= min_order_quantity));

do $$
declare f record; def text; patched text;
begin
  for f in select * from (values
    ('app_private.sales_pipeline'::regproc, $a$not in ('BusinessBuyer','ResellerShop')$a$, $b$not in ('BusinessBuyer','ResellerShop','Individual')$b$),
    ('app_private.sales_pipeline_board'::regproc, $a$('BusinessBuyer','ResellerShop','Unclassified')$a$, $b$('BusinessBuyer','ResellerShop','Individual','Unclassified')$b$),
    ('app_private.sales_pipeline_workspace'::regproc, $a$('BusinessBuyer','ResellerShop','Unclassified')$a$, $b$('BusinessBuyer','ResellerShop','Individual','Unclassified')$b$),
    ('app_private.sales_pipeline_search'::regproc, $a$not in ('BusinessBuyer','ResellerShop')$a$, $b$not in ('BusinessBuyer','ResellerShop','Individual')$b$),
    ('app_private.sales_advance'::regproc, $a$c.customer_model='ResellerShop' and$a$, $b$c.customer_model in ('ResellerShop','Individual') and$b$)
  ) v(fn,old,new) loop
    def:=pg_get_functiondef(f.fn);
    patched:=replace(def,f.old,f.new);
    if patched=def then raise exception 'Pattern not found in %', f.fn; end if;
    execute patched;
  end loop;
  for f in select * from (values ('app_private.sales_pipeline_board'::regproc),('app_private.sales_pipeline_workspace'::regproc)) v(fn) loop
    def:=pg_get_functiondef(f.fn);
    patched:=replace(def,$a$'ResellerShop',count(*) filter(where customer_model='ResellerShop'),$a$,
      $b$'ResellerShop',count(*) filter(where customer_model='ResellerShop'),'Individual',count(*) filter(where customer_model='Individual'),$b$);
    if patched=def then raise exception 'Count pattern not found in %', f.fn; end if;
    execute patched;
  end loop;
end $$;
