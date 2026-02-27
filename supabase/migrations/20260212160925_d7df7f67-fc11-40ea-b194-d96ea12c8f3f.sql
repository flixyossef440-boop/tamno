
-- Add AI review columns to bids table
ALTER TABLE public.bids
ADD COLUMN IF NOT EXISTS ai_review_score numeric DEFAULT NULL,
ADD COLUMN IF NOT EXISTS ai_review_notes text DEFAULT NULL,
ADD COLUMN IF NOT EXISTS is_approved boolean NOT NULL DEFAULT false;
