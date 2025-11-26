-- Migration: Make customer_email optional in orders table

ALTER TABLE public.orders 
ALTER COLUMN customer_email DROP NOT NULL;

