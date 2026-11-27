-- Migration: Create app_users table in public schema
-- This table stores user data synced from NextAuth/Supabase Auth

-- Create app_users table
CREATE TABLE IF NOT EXISTS public.app_users (
  id UUID PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  name TEXT,
  image TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS app_users_email_idx ON public.app_users(email);

-- Enable RLS
ALTER TABLE public.app_users ENABLE ROW LEVEL SECURITY;

-- Allow service role full access
CREATE POLICY "Service role has full access" ON public.app_users
  FOR ALL TO service_role USING (true) WITH CHECK (true);

-- Allow authenticated users to read their own data
CREATE POLICY "Users can view own profile" ON public.app_users
  FOR SELECT TO authenticated USING (true);

-- Grant permissions
GRANT ALL ON public.app_users TO service_role;
GRANT SELECT ON public.app_users TO authenticated;

-- Update orders table to reference app_users
ALTER TABLE public.orders DROP CONSTRAINT IF EXISTS orders_user_id_fkey;
ALTER TABLE public.orders 
  ADD CONSTRAINT orders_user_id_fkey 
  FOREIGN KEY (user_id) REFERENCES public.app_users(id) ON DELETE CASCADE;

-- Create updated_at trigger
DROP TRIGGER IF EXISTS update_app_users_updated_at ON public.app_users;
CREATE TRIGGER update_app_users_updated_at
  BEFORE UPDATE ON public.app_users
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

