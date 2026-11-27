-- Migration: Expose next_auth schema to PostgREST API
-- This allows the Supabase JS client to access the next_auth schema

-- Ensure schema exists
CREATE SCHEMA IF NOT EXISTS next_auth;

-- Grant usage to necessary roles
GRANT USAGE ON SCHEMA next_auth TO postgres, anon, authenticated, service_role;

-- Grant table permissions
GRANT ALL ON ALL TABLES IN SCHEMA next_auth TO postgres, service_role;
GRANT SELECT ON ALL TABLES IN SCHEMA next_auth TO anon, authenticated;

-- Grant sequence permissions
GRANT ALL ON ALL SEQUENCES IN SCHEMA next_auth TO postgres, service_role;
GRANT USAGE ON ALL SEQUENCES IN SCHEMA next_auth TO anon, authenticated;

-- Set default privileges for future tables
ALTER DEFAULT PRIVILEGES IN SCHEMA next_auth
GRANT ALL ON TABLES TO postgres, service_role;

ALTER DEFAULT PRIVILEGES IN SCHEMA next_auth
GRANT SELECT ON TABLES TO anon, authenticated;

-- Expose the schema in the API (PostgREST)
-- Note: You also need to add 'next_auth' to the exposed schemas in your Supabase Dashboard:
-- Project Settings > API > Exposed schemas > Add "next_auth"

-- Or you can do it via SQL (requires superuser):
-- ALTER ROLE authenticator SET pgrst.db_schemas TO 'public, next_auth';

-- Disable RLS on next_auth tables for service role access
ALTER TABLE IF EXISTS next_auth.users DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS next_auth.accounts DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS next_auth.sessions DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS next_auth.verification_tokens DISABLE ROW LEVEL SECURITY;

-- Recreate tables if they don't exist with proper structure
CREATE TABLE IF NOT EXISTS next_auth.users (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT,
  email TEXT UNIQUE,
  "emailVerified" TIMESTAMP WITH TIME ZONE,
  image TEXT
);

CREATE TABLE IF NOT EXISTS next_auth.accounts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  type TEXT NOT NULL,
  provider TEXT NOT NULL,
  "providerAccountId" TEXT NOT NULL,
  refresh_token TEXT,
  access_token TEXT,
  expires_at BIGINT,
  token_type TEXT,
  scope TEXT,
  id_token TEXT,
  session_state TEXT,
  "userId" UUID NOT NULL REFERENCES next_auth.users(id) ON DELETE CASCADE,
  UNIQUE(provider, "providerAccountId")
);

CREATE TABLE IF NOT EXISTS next_auth.sessions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  expires TIMESTAMP WITH TIME ZONE NOT NULL,
  "sessionToken" TEXT NOT NULL UNIQUE,
  "userId" UUID NOT NULL REFERENCES next_auth.users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS next_auth.verification_tokens (
  identifier TEXT NOT NULL,
  token TEXT NOT NULL UNIQUE,
  expires TIMESTAMP WITH TIME ZONE NOT NULL,
  PRIMARY KEY (identifier, token)
);

-- Re-grant after table creation
GRANT ALL ON next_auth.users TO postgres, service_role;
GRANT ALL ON next_auth.accounts TO postgres, service_role;
GRANT ALL ON next_auth.sessions TO postgres, service_role;
GRANT ALL ON next_auth.verification_tokens TO postgres, service_role;

GRANT SELECT ON next_auth.users TO anon, authenticated;
GRANT SELECT ON next_auth.accounts TO anon, authenticated;
GRANT SELECT ON next_auth.sessions TO anon, authenticated;
GRANT SELECT ON next_auth.verification_tokens TO anon, authenticated;

-- Create indexes
CREATE INDEX IF NOT EXISTS users_email_idx ON next_auth.users(email);
CREATE INDEX IF NOT EXISTS accounts_user_id_idx ON next_auth.accounts("userId");
CREATE INDEX IF NOT EXISTS sessions_user_id_idx ON next_auth.sessions("userId");

