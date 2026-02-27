
-- Add reputation_score and cancellations_count to user_gamification
ALTER TABLE public.user_gamification 
ADD COLUMN IF NOT EXISTS reputation_score numeric NOT NULL DEFAULT 50,
ADD COLUMN IF NOT EXISTS cancellations_count integer NOT NULL DEFAULT 0;

-- Function to calculate reputation score (0-100)
CREATE OR REPLACE FUNCTION public.calculate_reputation(
  p_avg_rating numeric,
  p_reviews_count integer,
  p_projects_completed integer,
  p_cancellations_count integer,
  p_avg_response_hours numeric
) RETURNS numeric
LANGUAGE plpgsql IMMUTABLE
SET search_path TO 'public'
AS $$
DECLARE
  score numeric := 50; -- base score
  rating_component numeric;
  completion_component numeric;
  reliability_component numeric;
  speed_component numeric;
BEGIN
  -- Rating component (0-30 points): avg_rating * 6, weighted by review count
  rating_component := LEAST((COALESCE(p_avg_rating, 0) / 5.0) * 30, 30);
  IF COALESCE(p_reviews_count, 0) < 3 THEN
    rating_component := rating_component * 0.5; -- less weight if few reviews
  END IF;

  -- Completion component (0-25 points): more completed = higher
  completion_component := LEAST(COALESCE(p_projects_completed, 0) * 2.5, 25);

  -- Reliability component (-25 to 0): cancellations hurt
  reliability_component := -1 * LEAST(COALESCE(p_cancellations_count, 0) * 5, 25);

  -- Speed component (0-15 points): faster response = higher
  IF COALESCE(p_avg_response_hours, 0) > 0 THEN
    speed_component := GREATEST(15 - (p_avg_response_hours / 4.0), 0);
  ELSE
    speed_component := 7.5; -- neutral if no data
  END IF;

  score := GREATEST(LEAST(
    10 + rating_component + completion_component + reliability_component + speed_component
  , 100), 0);

  RETURN ROUND(score, 1);
END;
$$;

-- Trigger function to auto-recalculate reputation
CREATE OR REPLACE FUNCTION public.update_reputation_score()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  avg_rat numeric;
  rev_count integer;
BEGIN
  SELECT COALESCE(avg_rating, 0), COALESCE(reviews_count, 0)
  INTO avg_rat, rev_count
  FROM public.profiles WHERE user_id = NEW.user_id;

  NEW.reputation_score := public.calculate_reputation(
    avg_rat, rev_count, NEW.projects_completed, NEW.cancellations_count, NEW.avg_response_hours
  );
  RETURN NEW;
END;
$$;

-- Trigger on user_gamification updates
CREATE TRIGGER trg_update_reputation
BEFORE INSERT OR UPDATE ON public.user_gamification
FOR EACH ROW
EXECUTE FUNCTION public.update_reputation_score();

-- Also recalculate reputation when profile rating changes
CREATE OR REPLACE FUNCTION public.sync_reputation_on_review()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  avg_rat numeric;
  rev_count integer;
BEGIN
  SELECT COALESCE(avg_rating, 0), COALESCE(reviews_count, 0)
  INTO avg_rat, rev_count
  FROM public.profiles WHERE user_id = NEW.reviewed_id;

  UPDATE public.user_gamification SET
    reputation_score = public.calculate_reputation(
      avg_rat, rev_count, projects_completed, cancellations_count, avg_response_hours
    ),
    updated_at = now()
  WHERE user_id = NEW.reviewed_id;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_sync_reputation_on_review
AFTER INSERT ON public.reviews
FOR EACH ROW
EXECUTE FUNCTION public.sync_reputation_on_review();
