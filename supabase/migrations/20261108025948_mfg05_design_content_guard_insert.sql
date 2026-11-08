do $$
declare definition text; updated text;
begin
 select pg_get_functiondef('app_private.guard_design_content()'::regprocedure) into definition;
 updated:=replace(definition,
$old$if TG_OP='UPDATE' and TG_TABLE_NAME='design_versions' and old.review_state in ('Draft','SharedForReview','Approved')
    and new.review_state in ('SharedForReview','Approved','Superseded') and new.review_state<>old.review_state
    and (to_jsonb(new)-'review_state')=(to_jsonb(old)-'review_state') then return new; end if;$old$,
$new$if TG_OP='UPDATE' and TG_TABLE_NAME='design_versions' then
    if old.review_state in ('Draft','SharedForReview','Approved')
      and new.review_state in ('SharedForReview','Approved','Superseded') and new.review_state<>old.review_state
      and (to_jsonb(new)-'review_state')=(to_jsonb(old)-'review_state') then return new; end if;
  end if;$new$);
 if updated=definition then raise exception 'Expected design content guard was not found'; end if;
 execute updated;
end $$;
