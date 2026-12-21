# Disposable PostgreSQL with the WeaveLink migrations. Never point this at a shared project.
FROM postgres:17-alpine
# Stub for the hosted pg_cron extension: scheduled jobs are accepted but never run here.
RUN cd /usr/local/share/postgresql/extension \
 && printf "comment='stub'\ndefault_version='1.0'\nrelocatable=false\n" > pg_cron.control \
 && printf "create schema cron;\ncreate table cron.job(jobname text primary key, schedule text, command text);\ncreate function cron.schedule(text,text,text) returns bigint language sql as \$f\$ insert into cron.job values(\$1,\$2,\$3) on conflict do nothing; select 1::bigint \$f\$;\n" > pg_cron--1.0.sql
COPY supabase/migrations /migrations
COPY .local/load/seed.sql /seed/catalog.sql
COPY monitoring/load-target/catalog-50.sql /seed/catalog-50.sql
COPY --chown=postgres:postgres --chmod=600 .local/load/db.crt .local/load/db.key /certs/
RUN chmod 700 /certs && chown postgres:postgres /certs
COPY monitoring/load-target/staff-session.sh /seed/staff-session.sh
COPY monitoring/load-target/init.sh /docker-entrypoint-initdb.d/init.sh
CMD ["postgres","-c","ssl=on","-c","ssl_cert_file=/certs/db.crt","-c","ssl_key_file=/certs/db.key"]
