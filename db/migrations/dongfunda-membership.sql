CREATE SCHEMA IF NOT EXISTS dongfunda_membership;

CREATE TABLE IF NOT EXISTS dongfunda_membership.members (
  email text PRIMARY KEY,
  display_name text NOT NULL,
  phone text NOT NULL,
  gender text NOT NULL,
  age_range text NOT NULL,
  verified_at bigint NOT NULL
);

CREATE TABLE IF NOT EXISTS dongfunda_membership.links (
  hash text PRIMARY KEY,
  email text NOT NULL,
  profile jsonb,
  expires bigint NOT NULL
);

CREATE TABLE IF NOT EXISTS dongfunda_membership.sessions (
  hash text PRIMARY KEY,
  email text NOT NULL,
  expires bigint NOT NULL
);

CREATE TABLE IF NOT EXISTS dongfunda_membership.attempts (
  scope text NOT NULL,
  bucket bigint NOT NULL,
  count integer NOT NULL,
  PRIMARY KEY (scope, bucket)
);

CREATE TABLE IF NOT EXISTS dongfunda_membership.course_enrollments (
  email text PRIMARY KEY,
  display_name text NOT NULL,
  added_at bigint NOT NULL
);
