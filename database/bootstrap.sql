-- Bootstrap for the grc360 database. Run once as a superuser (requires psql 15+ for \getenv):
--
--   $env:APP_DB_PASSWORD = "choose-a-strong-password"
--   psql -U postgres -h 127.0.0.1 -f database/bootstrap.sql
--
-- Safe to re-run: existing role/database are left untouched.
-- Schema objects are created by Flyway migrations, not here.

\set ON_ERROR_STOP on
\getenv app_password APP_DB_PASSWORD

-- Stop early if the environment variable is missing...
\if :{?app_password}
\else
  \echo 'ERROR: APP_DB_PASSWORD is not set in this terminal.'
  \quit
\endif

-- ...or empty
SELECT (:'app_password' = '') AS empty_password \gset
\if :empty_password
  \echo 'ERROR: APP_DB_PASSWORD is empty.'
  \quit
\endif

-- Role (only if absent)
SELECT format('CREATE ROLE grc_app LOGIN PASSWORD %L', :'app_password')
WHERE NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'grc_app')
\gexec

-- Database (only if absent); CREATE DATABASE cannot run inside a DO block
SELECT 'CREATE DATABASE grc360 OWNER grc_app ENCODING ''UTF8'''
WHERE NOT EXISTS (SELECT 1 FROM pg_database WHERE datname = 'grc360')
\gexec

-- Only the app role may connect (owner already has full privileges on its database)
REVOKE ALL ON DATABASE grc360 FROM PUBLIC;