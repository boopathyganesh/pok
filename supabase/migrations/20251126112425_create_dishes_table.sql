-- Migration: Create dishes table for menu items
-- Dishes can be managed by admin and selected when creating orders

CREATE TABLE IF NOT EXISTS public.dishes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  price DECIMAL(10,2) NOT NULL,
  image_url TEXT,
  category TEXT DEFAULT 'main',
  is_available BOOLEAN DEFAULT true,
  user_id UUID NOT NULL REFERENCES public.app_users(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS dishes_user_id_idx ON public.dishes(user_id);
CREATE INDEX IF NOT EXISTS dishes_category_idx ON public.dishes(category);
CREATE INDEX IF NOT EXISTS dishes_is_available_idx ON public.dishes(is_available);
CREATE INDEX IF NOT EXISTS dishes_name_idx ON public.dishes(name);

-- Disable RLS (service role manages this)
ALTER TABLE public.dishes DISABLE ROW LEVEL SECURITY;

-- Grant permissions
GRANT ALL ON public.dishes TO postgres, service_role;
GRANT SELECT ON public.dishes TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.dishes TO authenticated;

-- Create updated_at trigger
DROP TRIGGER IF EXISTS update_dishes_updated_at ON public.dishes;
CREATE TRIGGER update_dishes_updated_at
  BEFORE UPDATE ON public.dishes
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

