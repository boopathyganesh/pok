-- Migration: Fix RLS for app_users table
-- The service role should bypass RLS, but we need to ensure it's set up correctly

-- Disable RLS completely for app_users (service role will manage this table)
ALTER TABLE public.app_users DISABLE ROW LEVEL SECURITY;

-- Or if you want to keep RLS, grant the service_role bypass
-- (Service role should bypass RLS by default, but let's be explicit)

-- Also ensure the orders table allows service role
ALTER TABLE public.orders DISABLE ROW LEVEL SECURITY;

-- Grant all permissions explicitly
GRANT ALL ON public.app_users TO postgres, service_role;
GRANT SELECT ON public.app_users TO anon, authenticated;

GRANT ALL ON public.orders TO postgres, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.orders TO authenticated;

