
-- Gamification table for user points, level, and badges
CREATE TABLE public.user_gamification (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE,
  points INTEGER NOT NULL DEFAULT 0,
  level TEXT NOT NULL DEFAULT 'beginner',
  badges TEXT[] DEFAULT '{}',
  projects_published INTEGER NOT NULL DEFAULT 0,
  bids_submitted INTEGER NOT NULL DEFAULT 0,
  projects_completed INTEGER NOT NULL DEFAULT 0,
  positive_reviews INTEGER NOT NULL DEFAULT 0,
  avg_response_hours NUMERIC DEFAULT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.user_gamification ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view all gamification data"
ON public.user_gamification FOR SELECT USING (true);

CREATE POLICY "Users can update their own gamification"
ON public.user_gamification FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own gamification"
ON public.user_gamification FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Function to calculate level based on points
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
$$ LANGUAGE plpgsql IMMUTABLE;

-- Function to calculate badges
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
$$ LANGUAGE plpgsql IMMUTABLE;

-- Trigger: Award points when a project is created
CREATE OR REPLACE FUNCTION public.on_project_created_gamification()
RETURNS TRIGGER AS $$
DECLARE
  new_points INTEGER;
  new_published INTEGER;
BEGIN
  INSERT INTO public.user_gamification (user_id, points, projects_published)
  VALUES (NEW.owner_id, 10, 1)
  ON CONFLICT (user_id) DO UPDATE SET
    points = user_gamification.points + 10,
    projects_published = user_gamification.projects_published + 1,
    updated_at = now();

  SELECT points, projects_published INTO new_points, new_published
  FROM public.user_gamification WHERE user_id = NEW.owner_id;

  UPDATE public.user_gamification SET
    level = public.calculate_level(new_points),
    badges = public.calculate_badges(new_published, bids_submitted, projects_completed, positive_reviews, new_points)
  WHERE user_id = NEW.owner_id;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE TRIGGER trg_project_created_gamification
AFTER INSERT ON public.projects
FOR EACH ROW EXECUTE FUNCTION public.on_project_created_gamification();

-- Trigger: Award points when a bid is created
CREATE OR REPLACE FUNCTION public.on_bid_created_gamification()
RETURNS TRIGGER AS $$
DECLARE
  new_points INTEGER;
  new_bids INTEGER;
BEGIN
  INSERT INTO public.user_gamification (user_id, points, bids_submitted)
  VALUES (NEW.bidder_id, 5, 1)
  ON CONFLICT (user_id) DO UPDATE SET
    points = user_gamification.points + 5,
    bids_submitted = user_gamification.bids_submitted + 1,
    updated_at = now();

  SELECT points, bids_submitted INTO new_points, new_bids
  FROM public.user_gamification WHERE user_id = NEW.bidder_id;

  UPDATE public.user_gamification SET
    level = public.calculate_level(new_points),
    badges = public.calculate_badges(projects_published, new_bids, projects_completed, positive_reviews, new_points)
  WHERE user_id = NEW.bidder_id;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE TRIGGER trg_bid_created_gamification
AFTER INSERT ON public.bids
FOR EACH ROW EXECUTE FUNCTION public.on_bid_created_gamification();

-- Trigger: Award points when project is completed
CREATE OR REPLACE FUNCTION public.on_project_completed_gamification()
RETURNS TRIGGER AS $$
DECLARE
  new_points INTEGER;
  new_completed INTEGER;
BEGIN
  IF NEW.status = 'completed' AND OLD.status != 'completed' THEN
    INSERT INTO public.user_gamification (user_id, points, projects_completed)
    VALUES (NEW.owner_id, 25, 1)
    ON CONFLICT (user_id) DO UPDATE SET
      points = user_gamification.points + 25,
      projects_completed = user_gamification.projects_completed + 1,
      updated_at = now();

    SELECT points, projects_completed INTO new_points, new_completed
    FROM public.user_gamification WHERE user_id = NEW.owner_id;

    UPDATE public.user_gamification SET
      level = public.calculate_level(new_points),
      badges = public.calculate_badges(projects_published, bids_submitted, new_completed, positive_reviews, new_points)
    WHERE user_id = NEW.owner_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE TRIGGER trg_project_completed_gamification
AFTER UPDATE ON public.projects
FOR EACH ROW EXECUTE FUNCTION public.on_project_completed_gamification();

-- Trigger: Award points on positive review (rating >= 4)
CREATE OR REPLACE FUNCTION public.on_review_created_gamification()
RETURNS TRIGGER AS $$
DECLARE
  new_points INTEGER;
  new_reviews INTEGER;
BEGIN
  IF NEW.rating >= 4 THEN
    INSERT INTO public.user_gamification (user_id, points, positive_reviews)
    VALUES (NEW.reviewed_id, 15, 1)
    ON CONFLICT (user_id) DO UPDATE SET
      points = user_gamification.points + 15,
      positive_reviews = user_gamification.positive_reviews + 1,
      updated_at = now();

    SELECT points, positive_reviews INTO new_points, new_reviews
    FROM public.user_gamification WHERE user_id = NEW.reviewed_id;

    UPDATE public.user_gamification SET
      level = public.calculate_level(new_points),
      badges = public.calculate_badges(projects_published, bids_submitted, projects_completed, new_reviews, new_points)
    WHERE user_id = NEW.reviewed_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE TRIGGER trg_review_created_gamification
AFTER INSERT ON public.reviews
FOR EACH ROW EXECUTE FUNCTION public.on_review_created_gamification();

-- Create trigger for updated_at
CREATE TRIGGER update_user_gamification_updated_at
BEFORE UPDATE ON public.user_gamification
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
