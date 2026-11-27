-- Locks Supabase's automatic REST and GraphQL API out of the app's tables.
--
-- The app reads and writes through Prisma as the table owner, which row level security does not
-- restrict. Supabase also publishes every table in "public" through its Data API to anyone holding the
-- anon key, and that key is public by design. Here every table gets row level security with no policy
-- (so the API sees no rows), and the API roles lose their rights, including for tables added later.
--
-- Safe to run again at any time. On a database without Supabase's roles (local Postgres) it only
-- switches on row level security, which changes nothing for the owner.
-- Applied by migration 20261122090100_supabase_lockdown and again after every `npm run supabase:migrate`.

DO $$
DECLARE
  t record;
  api_roles text;
BEGIN
  FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t.tablename);
  END LOOP;

  SELECT string_agg(quote_ident(rolname), ', ') INTO api_roles
  FROM pg_roles WHERE rolname IN ('anon', 'authenticated', 'service_role');

  IF api_roles IS NOT NULL THEN
    EXECUTE format('REVOKE ALL ON ALL TABLES IN SCHEMA public FROM %s', api_roles);
    EXECUTE format('REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM %s', api_roles);
    EXECUTE format('REVOKE ALL ON ALL FUNCTIONS IN SCHEMA public FROM %s', api_roles);
    EXECUTE format('ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM %s', api_roles);
    EXECUTE format('ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM %s', api_roles);
    EXECUTE format('ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON FUNCTIONS FROM %s', api_roles);
  END IF;
END $$;
