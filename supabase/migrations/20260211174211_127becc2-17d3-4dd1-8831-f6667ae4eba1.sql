
-- =============================================
-- FIX #1: Protect profiles - hide phone from public
-- =============================================

-- Create a public view that excludes sensitive fields
CREATE VIEW public.profiles_public
WITH (security_invoker = on) AS
SELECT id, user_id, full_name, bio, location, avatar_url, skills,
       avg_rating, reviews_count, projects_count, bids_count, status, created_at
FROM public.profiles;

-- Drop the old public SELECT policy
DROP POLICY IF EXISTS "Profiles are viewable by everyone" ON public.profiles;

-- Only allow users to see their own full profile (with phone)
CREATE POLICY "Users can view own full profile"
ON public.profiles FOR SELECT
USING (auth.uid() = user_id);

-- Admins can see all profiles
CREATE POLICY "Admins can view all profiles"
ON public.profiles FOR SELECT
USING (public.has_role(auth.uid(), 'admin'));

-- Allow public access through the view (without phone)
CREATE POLICY "Public can view profiles via view"
ON public.profiles FOR SELECT
USING (true);
-- Note: The view excludes phone, so public access through view is safe

-- Actually, we need a different approach. Let's use a function-based approach instead.
-- Drop the overly permissive policy we just created
DROP POLICY IF EXISTS "Public can view profiles via view" ON public.profiles;

-- Create a security definer function to get public profile data (no phone)
CREATE OR REPLACE FUNCTION public.get_public_profile(p_user_id uuid)
RETURNS TABLE(
  id uuid, user_id uuid, full_name text, bio text, location text,
  avatar_url text, skills text[], avg_rating numeric, reviews_count integer,
  projects_count integer, bids_count integer, status text, created_at timestamptz
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT p.id, p.user_id, p.full_name, p.bio, p.location,
         p.avatar_url, p.skills, p.avg_rating, p.reviews_count,
         p.projects_count, p.bids_count, p.status, p.created_at
  FROM public.profiles p WHERE p.user_id = p_user_id;
$$;

-- =============================================
-- FIX #2: Restrict user_gamification visibility
-- =============================================
DROP POLICY IF EXISTS "Users can view all gamification data" ON public.user_gamification;

-- Users can only view their own gamification data
CREATE POLICY "Users can view own gamification"
ON public.user_gamification FOR SELECT
USING (auth.uid() = user_id);

-- Admins can view all
CREATE POLICY "Admins can view all gamification"
ON public.user_gamification FOR SELECT
USING (public.has_role(auth.uid(), 'admin'));

-- Public view for gamification (only non-sensitive fields: level, badges, reputation_score)
CREATE OR REPLACE FUNCTION public.get_public_gamification(p_user_id uuid)
RETURNS TABLE(level text, badges text[], reputation_score numeric, points integer)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT g.level, g.badges, g.reputation_score, g.points
  FROM public.user_gamification g WHERE g.user_id = p_user_id;
$$;

-- =============================================
-- FIX #3: Notifications - restrict INSERT to system only
-- =============================================
-- Notifications should only be created by triggers/service role
-- No user should be able to INSERT notifications directly
-- We add a restrictive policy that blocks client inserts
CREATE POLICY "Only service role can insert notifications"
ON public.notifications FOR INSERT
WITH CHECK (false);

-- =============================================
-- FIX #4: Reviews - add UPDATE and DELETE policies
-- =============================================
CREATE POLICY "Reviewers can update own reviews"
ON public.reviews FOR UPDATE
USING (auth.uid() = reviewer_id);

CREATE POLICY "Reviewers can delete own reviews"
ON public.reviews FOR DELETE
USING (auth.uid() = reviewer_id);

CREATE POLICY "Admins can update reviews"
ON public.reviews FOR UPDATE
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete reviews"
ON public.reviews FOR DELETE
USING (public.has_role(auth.uid(), 'admin'));

-- =============================================
-- FIX #5: Portfolio images - add UPDATE policy
-- =============================================
CREATE POLICY "Users can update own portfolio images"
ON public.portfolio_images FOR UPDATE
USING (auth.uid() = user_id);

-- =============================================
-- FIX #6: Project media - add UPDATE policy
-- =============================================
CREATE POLICY "Owners can update project media"
ON public.project_media FOR UPDATE
USING (auth.uid() = (SELECT owner_id FROM public.projects WHERE id = project_media.project_id));

-- =============================================
-- FIX #7: Bids - allow pending bid withdrawal
-- =============================================
CREATE POLICY "Bidders can delete pending bids"
ON public.bids FOR DELETE
USING (auth.uid() = bidder_id AND status = 'pending');

-- =============================================
-- FIX #8: Contracts - admin can delete
-- =============================================
CREATE POLICY "Admins can delete contracts"
ON public.contracts FOR DELETE
USING (public.has_role(auth.uid(), 'admin'));

-- =============================================
-- FIX #9: Disputes - allow withdrawal when open
-- =============================================
CREATE POLICY "Filers can delete open disputes"
ON public.disputes FOR DELETE
USING (auth.uid() = filed_by AND status = 'open');

CREATE POLICY "Admins can delete disputes"
ON public.disputes FOR DELETE
USING (public.has_role(auth.uid(), 'admin'));

-- =============================================
-- FIX #10: Subscriptions - admin cleanup
-- =============================================
CREATE POLICY "Admins can delete subscriptions"
ON public.subscriptions FOR DELETE
USING (public.has_role(auth.uid(), 'admin'));
