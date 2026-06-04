-- FEMS PostgreSQL databases (active services only)
-- Run as superuser, e.g.:
--   psql -U postgres -f scripts/init-databases.sql
--   psql -U postgres -p 5432 -f scripts/init-databases.sql

CREATE DATABASE auth_database;
CREATE DATABASE extinguishers_database;
