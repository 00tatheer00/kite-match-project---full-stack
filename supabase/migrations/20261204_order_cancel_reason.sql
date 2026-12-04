-- Admin can record why an order was cancelled (shown only in the admin panel).
-- Run once in Supabase → SQL Editor.
alter table public.orders add column if not exists "cancelReason" text;
