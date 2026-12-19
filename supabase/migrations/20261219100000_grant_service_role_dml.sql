-- Edge Functions use the service role client for trusted writes.
-- That role was missing table DML, so analyze-skin failed with:
-- permission denied for table style_profile

grant usage on schema public to service_role;

grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;

alter default privileges in schema public
  grant select, insert, update, delete on tables to service_role;
alter default privileges in schema public
  grant usage, select on sequences to service_role;
