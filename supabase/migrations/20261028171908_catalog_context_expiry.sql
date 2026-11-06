-- Logical expiry is enforced by the API; remove expired text physically within one minute.
create extension if not exists pg_cron with schema pg_catalog;
select cron.schedule('weavelink-catalog-context-expiry','* * * * *',
  $job$delete from app_private.catalog_conversations where expires_at <= now();
       delete from app_private.catalog_ai_leases where expires_at <= now();$job$);
