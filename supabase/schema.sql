-- POK Database Schema
-- This file is for reference. Use migrations for actual database changes.
-- See: supabase/migrations/20251126112419_add_orders_table.sql

-- ============================================
-- Tables Overview
-- ============================================

-- public.users        - User profiles (synced from auth.users)
-- public.accounts     - OAuth provider accounts (NextAuth)
-- public.sessions     - Database sessions (NextAuth)
-- public.verification_tokens - Email verification (NextAuth)
-- public.orders       - Customer orders

-- ============================================
-- Schema
-- ============================================

-- Users (extends auth.users)
-- id, name, email, email_verified, image, created_at, updated_at

-- Accounts (OAuth)
-- id, user_id, type, provider, provider_account_id, refresh_token,
-- access_token, expires_at, token_type, scope, id_token, session_state

-- Sessions
-- id, session_token, user_id, expires

-- Verification Tokens
-- identifier, token, expires

-- Orders
-- id, customer_name, customer_email, customer_phone, items (JSONB),
-- total, status, notes, user_id, created_at, updated_at

-- ============================================
-- Order Item Structure (JSONB)
-- ============================================
-- [
--   {
--     "id": "string",
--     "name": "string",
--     "quantity": number,
--     "price": number
--   }
-- ]

-- ============================================
-- Order Status Values
-- ============================================
-- 'pending' | 'processing' | 'completed' | 'cancelled'
