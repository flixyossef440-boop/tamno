
-- Fix search path for calculate_level
CREATE OR REPLACE FUNCTION public.calculate_level(p_points INTEGER)
RETURNS TEXT AS $$
BEGIN
  IF p_points >= 1000 THEN RETURN 'elite';
  ELSIF p_points >= 500 THEN RETURN 'expert';
  ELSIF p_points >= 200 THEN RETURN 'professional';
  ELSIF p_points >= 50 THEN RETURN 'intermediate';
  ELSE RETURN 'beginner';
  END IF;
END;
$$ LANGUAGE plpgsql IMMUTABLE SET search_path = public;

-- Fix search path for calculate_badges
CREATE OR REPLACE FUNCTION public.calculate_badges(
  p_projects_published INTEGER,
  p_bids_submitted INTEGER,
  p_projects_completed INTEGER,
  p_positive_reviews INTEGER,
  p_points INTEGER
)
RETURNS TEXT[] AS $$
DECLARE
  badges TEXT[] := '{}';
BEGIN
  IF p_projects_published >= 1 THEN badges := array_append(badges, 'first_project'); END IF;
  IF p_projects_published >= 10 THEN badges := array_append(badges, 'project_master'); END IF;
  IF p_bids_submitted >= 5 THEN badges := array_append(badges, 'active_bidder'); END IF;
  IF p_bids_submitted >= 25 THEN badges := array_append(badges, 'bid_expert'); END IF;
  IF p_projects_completed >= 1 THEN badges := array_append(badges, 'first_completion'); END IF;
  IF p_projects_completed >= 10 THEN badges := array_append(badges, 'completion_pro'); END IF;
  IF p_positive_reviews >= 5 THEN badges := array_append(badges, 'trusted'); END IF;
  IF p_positive_reviews >= 20 THEN badges := array_append(badges, 'highly_rated'); END IF;
  IF p_points >= 1000 THEN badges := array_append(badges, 'elite_member'); END IF;
  RETURN badges;
END;
$$ LANGUAGE plpgsql IMMUTABLE SET search_path = public;
