
-- Prevent multiple accepted bids per project
CREATE UNIQUE INDEX IF NOT EXISTS unique_accepted_bid_per_project 
ON public.bids (project_id) 
WHERE status = 'accepted';
