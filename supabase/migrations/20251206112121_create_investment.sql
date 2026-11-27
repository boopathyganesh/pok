-- Migration: Create investments table
-- Created: 2025-11-26

-- ============================================
-- Investments Table
-- ============================================

CREATE TABLE IF NOT EXISTS public.investments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  payment_mode TEXT NOT NULL CHECK (payment_mode IN ('cash', 'upi', 'card', 'other')),
  paid_by TEXT NOT NULL CHECK (paid_by IN ('chitra', 'santhiya', 'other')),
  purchase_date DATE NOT NULL,
  notes TEXT,
  user_id UUID NOT NULL REFERENCES public.app_users(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- Indexes
-- ============================================

CREATE INDEX IF NOT EXISTS investments_user_id_idx ON public.investments(user_id);
CREATE INDEX IF NOT EXISTS investments_purchase_date_idx ON public.investments(purchase_date DESC);
CREATE INDEX IF NOT EXISTS investments_payment_mode_idx ON public.investments(payment_mode);
CREATE INDEX IF NOT EXISTS investments_paid_by_idx ON public.investments(paid_by);

-- ============================================
-- Row Level Security (RLS)
-- ============================================

ALTER TABLE public.investments ENABLE ROW LEVEL SECURITY;

-- Investments policies
CREATE POLICY "Users can view own investments" ON public.investments
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own investments" ON public.investments
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own investments" ON public.investments
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own investments" ON public.investments
  FOR DELETE USING (auth.uid() = user_id);

-- ============================================
-- Triggers
-- ============================================

-- Trigger for investments table
DROP TRIGGER IF EXISTS update_investments_updated_at ON public.investments;
CREATE TRIGGER update_investments_updated_at
  BEFORE UPDATE ON public.investments
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================
-- Grant permissions
-- ============================================

GRANT ALL ON public.investments TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.investments TO authenticated;

