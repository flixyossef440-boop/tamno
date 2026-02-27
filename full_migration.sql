-- ============================================================
-- TAMNO FULL DATABASE MIGRATION
-- Run this in Supabase SQL Editor on your new project
-- ============================================================

-- ============================================================
-- MIGRATION 1: Core tables (profiles, projects, bids, messages, notifications)
-- ============================================================

-- Create user roles enum
CREATE TYPE public.app_role AS ENUM ('employer', 'provider', 'admin');

-- Create user_roles table
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role app_role NOT NULL,
  UNIQUE (user_id, role)
);
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Security definer function to check roles
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role
  )
$$;

-- RLS for user_roles
CREATE POLICY "Users can view their own roles" ON public.user_roles
  FOR SELECT USING (auth.uid() = user_id);

-- Project status enum
CREATE TYPE public.project_status AS ENUM ('open', 'in_progress', 'completed', 'cancelled');

-- Bid status enum
CREATE TYPE public.bid_status AS ENUM ('pending', 'accepted', 'rejected');

-- Profiles table
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  full_name TEXT NOT NULL DEFAULT '',
  phone TEXT,
  avatar_url TEXT,
  bio TEXT,
  skills TEXT[],
  location TEXT,
  email TEXT,
  avg_rating NUMERIC DEFAULT 0,
  reviews_count INTEGER DEFAULT 0,
  projects_count INTEGER DEFAULT 0,
  bids_count INTEGER DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Projects table
CREATE TABLE public.projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL,
  budget NUMERIC,
  duration_days INTEGER,
  location TEXT,
  status project_status NOT NULL DEFAULT 'open',
  bids_count INTEGER NOT NULL DEFAULT 0,
  is_approved BOOLEAN NOT NULL DEFAULT false,
  ai_review_score NUMERIC DEFAULT NULL,
  ai_review_notes TEXT DEFAULT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Approved projects are viewable by everyone" ON public.projects FOR SELECT USING (is_approved = true);
CREATE POLICY "Owners can view own projects" ON public.projects FOR SELECT TO authenticated USING (auth.uid() = owner_id);
CREATE POLICY "Admins can view all projects" ON public.projects FOR SELECT TO authenticated USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Users can create projects" ON public.projects FOR INSERT WITH CHECK (auth.uid() = owner_id);
CREATE POLICY "Owners can update own projects" ON public.projects FOR UPDATE USING (auth.uid() = owner_id);
CREATE POLICY "Owners can delete own projects" ON public.projects FOR DELETE USING (auth.uid() = owner_id);
CREATE POLICY "Admins can update projects" ON public.projects FOR UPDATE USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can delete projects" ON public.projects FOR DELETE USING (public.has_role(auth.uid(), 'admin'));

-- Bids table
CREATE TABLE public.bids (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE NOT NULL,
  bidder_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  price NUMERIC NOT NULL,
  duration_days INTEGER NOT NULL,
  message TEXT,
  status bid_status NOT NULL DEFAULT 'pending',
  ai_review_score NUMERIC DEFAULT NULL,
  ai_review_notes TEXT DEFAULT NULL,
  is_approved BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.bids ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Project owners and bidders can view bids" ON public.bids
  FOR SELECT USING (
    auth.uid() = bidder_id OR
    auth.uid() IN (SELECT owner_id FROM public.projects WHERE id = project_id)
  );
CREATE POLICY "Authenticated users can create bids" ON public.bids
  FOR INSERT WITH CHECK (auth.uid() = bidder_id);
CREATE POLICY "Project owners can update bid status" ON public.bids
  FOR UPDATE USING (
    auth.uid() IN (SELECT owner_id FROM public.projects WHERE id = project_id)
  );
CREATE POLICY "Admins can view all bids" ON public.bids FOR SELECT USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can update bids" ON public.bids FOR UPDATE USING (public.has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Bidders can delete pending bids" ON public.bids FOR DELETE USING (auth.uid() = bidder_id AND status = 'pending');

-- Prevent multiple accepted bids per project
CREATE UNIQUE INDEX IF NOT EXISTS unique_accepted_bid_per_project 
ON public.bids (project_id) 
WHERE status = 'accepted';

-- Auto-update bids_count
CREATE OR REPLACE FUNCTION public.update_bids_count()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.projects SET bids_count = bids_count + 1 WHERE id = NEW.project_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.projects SET bids_count = bids_count - 1 WHERE id = OLD.project_id;
  END IF;
  RETURN NULL;
END;
$$;

CREATE TRIGGER on_bid_change
  AFTER INSERT OR DELETE ON public.bids
  FOR EACH ROW EXECUTE FUNCTION public.update_bids_count();

-- Messages table
CREATE TABLE public.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE NOT NULL,
  sender_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Project participants can view messages" ON public.messages
  FOR SELECT USING (
    auth.uid() IN (
      SELECT owner_id FROM public.projects WHERE id = project_id
      UNION
      SELECT bidder_id FROM public.bids WHERE project_id = messages.project_id AND status = 'accepted'
    )
  );
CREATE POLICY "Project participants can send messages" ON public.messages
  FOR INSERT WITH CHECK (
    auth.uid() = sender_id AND
    auth.uid() IN (
      SELECT owner_id FROM public.projects WHERE id = project_id
      UNION
      SELECT bidder_id FROM public.bids WHERE project_id = messages.project_id AND status = 'accepted'
    )
  );
CREATE POLICY "Admins can view all messages" ON public.messages FOR SELECT USING (public.has_role(auth.uid(), 'admin'));

-- Enable realtime for messages
ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;

-- Notifications table
CREATE TABLE public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  body TEXT,
  is_read BOOLEAN NOT NULL DEFAULT false,
  link TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own notifications" ON public.notifications FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can update own notifications" ON public.notifications FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Only service role can insert notifications" ON public.notifications FOR INSERT WITH CHECK (false);
CREATE POLICY "Admins can view all notifications" ON public.notifications FOR SELECT USING (public.has_role(auth.uid(), 'admin'));

-- Enable realtime for notifications
ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;

-- Updated_at trigger function
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_projects_updated_at BEFORE UPDATE ON public.projects FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Auto-create profile + role on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  user_role app_role;
BEGIN
  user_role := COALESCE((NEW.raw_user_meta_data->>'role')::app_role, 'employer');
  IF user_role = 'admin' THEN
    user_role := 'employer';
  END IF;

  INSERT INTO public.profiles (user_id, full_name, email, phone)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    NEW.email,
    NULLIF(NEW.raw_user_meta_data->>'phone', '')
  );

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, user_role);

  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================
-- MIGRATION 2: Reviews, Portfolio, Profile Stats, Indexes
-- ============================================================

-- Reviews table
CREATE TABLE public.reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE NOT NULL,
  reviewer_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  reviewed_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Reviews are viewable by everyone" ON public.reviews FOR SELECT USING (true);
CREATE POLICY "Users can create reviews" ON public.reviews FOR INSERT WITH CHECK (auth.uid() = reviewer_id);
CREATE POLICY "Reviewers can update own reviews" ON public.reviews FOR UPDATE USING (auth.uid() = reviewer_id);
CREATE POLICY "Reviewers can delete own reviews" ON public.reviews FOR DELETE USING (auth.uid() = reviewer_id);
CREATE POLICY "Admins can update reviews" ON public.reviews FOR UPDATE USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can delete reviews" ON public.reviews FOR DELETE USING (public.has_role(auth.uid(), 'admin'));

-- Trigger to update profile stats after review
CREATE OR REPLACE FUNCTION public.update_profile_rating()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.profiles SET
    avg_rating = (SELECT COALESCE(AVG(rating), 0) FROM public.reviews WHERE reviewed_id = NEW.reviewed_id),
    reviews_count = (SELECT COUNT(*) FROM public.reviews WHERE reviewed_id = NEW.reviewed_id)
  WHERE user_id = NEW.reviewed_id;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_review_created
  AFTER INSERT ON public.reviews
  FOR EACH ROW EXECUTE FUNCTION public.update_profile_rating();

-- Trigger to update profile projects_count
CREATE OR REPLACE FUNCTION public.update_profile_projects_count()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.profiles SET projects_count = projects_count + 1 WHERE user_id = NEW.owner_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.profiles SET projects_count = projects_count - 1 WHERE user_id = OLD.owner_id;
  END IF;
  RETURN NULL;
END;
$$;

CREATE TRIGGER on_project_count_change
  AFTER INSERT OR DELETE ON public.projects
  FOR EACH ROW EXECUTE FUNCTION public.update_profile_projects_count();

-- Trigger to update profile bids_count
CREATE OR REPLACE FUNCTION public.update_profile_bids_count()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.profiles SET bids_count = bids_count + 1 WHERE user_id = NEW.bidder_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.profiles SET bids_count = bids_count - 1 WHERE user_id = OLD.bidder_id;
  END IF;
  RETURN NULL;
END;
$$;

CREATE TRIGGER on_bid_count_change
  AFTER INSERT OR DELETE ON public.bids
  FOR EACH ROW EXECUTE FUNCTION public.update_profile_bids_count();

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_projects_owner ON public.projects(owner_id);
CREATE INDEX IF NOT EXISTS idx_projects_category ON public.projects(category);
CREATE INDEX IF NOT EXISTS idx_projects_status ON public.projects(status);
CREATE INDEX IF NOT EXISTS idx_bids_project ON public.bids(project_id);
CREATE INDEX IF NOT EXISTS idx_bids_bidder ON public.bids(bidder_id);
CREATE INDEX IF NOT EXISTS idx_messages_project ON public.messages(project_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON public.notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_reviews_reviewed ON public.reviews(reviewed_id);

-- Portfolio images table for providers
CREATE TABLE public.portfolio_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  image_url TEXT NOT NULL,
  caption TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.portfolio_images ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Portfolio images are viewable by everyone" ON public.portfolio_images FOR SELECT USING (true);
CREATE POLICY "Users can manage own portfolio" ON public.portfolio_images FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own portfolio" ON public.portfolio_images FOR DELETE USING (auth.uid() = user_id);
CREATE POLICY "Users can update own portfolio images" ON public.portfolio_images FOR UPDATE USING (auth.uid() = user_id);

-- ============================================================
-- MIGRATION 3: Admin policies for user_roles
-- ============================================================

CREATE POLICY "Admins can view all user_roles" ON public.user_roles
  FOR SELECT TO authenticated USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can insert user_roles" ON public.user_roles
  FOR INSERT WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can update user_roles" ON public.user_roles
  FOR UPDATE USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can delete user_roles" ON public.user_roles
  FOR DELETE USING (has_role(auth.uid(), 'admin'::app_role));

-- ============================================================
-- MIGRATION 4: Storage bucket for project media
-- ============================================================

INSERT INTO storage.buckets (id, name, public) VALUES ('project-media', 'project-media', true);

-- Storage policies
CREATE POLICY "Anyone can view project media"
ON storage.objects FOR SELECT
USING (bucket_id = 'project-media');

CREATE POLICY "Authenticated users can upload project media"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'project-media');

CREATE POLICY "Users can delete own project media"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'project-media' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Create project_media table
CREATE TABLE public.project_media (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  media_type TEXT NOT NULL DEFAULT 'image',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.project_media ENABLE ROW LEVEL SECURITY;

CREATE POLICY "View media for approved projects" ON public.project_media FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.projects 
    WHERE projects.id = project_media.project_id 
    AND (projects.is_approved = true OR projects.owner_id = auth.uid())
  )
  OR public.has_role(auth.uid(), 'admin')
);

CREATE POLICY "Owners can insert project media" ON public.project_media FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = (SELECT owner_id FROM public.projects WHERE id = project_id));

CREATE POLICY "Owners can delete project media" ON public.project_media FOR DELETE
TO authenticated
USING (auth.uid() = (SELECT owner_id FROM public.projects WHERE id = project_id));

CREATE POLICY "Owners can update project media" ON public.project_media FOR UPDATE
USING (auth.uid() = (SELECT owner_id FROM public.projects WHERE id = project_media.project_id));

-- ============================================================
-- MIGRATION 5: Gamification system
-- ============================================================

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
  reputation_score NUMERIC NOT NULL DEFAULT 50,
  cancellations_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.user_gamification ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own gamification" ON public.user_gamification FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Admins can view all gamification" ON public.user_gamification FOR SELECT USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Users can update their own gamification" ON public.user_gamification FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own gamification" ON public.user_gamification FOR INSERT WITH CHECK (auth.uid() = user_id);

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
$$ LANGUAGE plpgsql IMMUTABLE SET search_path = public;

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
$$ LANGUAGE plpgsql IMMUTABLE SET search_path = public;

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
  score numeric := 50;
  rating_component numeric;
  completion_component numeric;
  reliability_component numeric;
  speed_component numeric;
BEGIN
  rating_component := LEAST((COALESCE(p_avg_rating, 0) / 5.0) * 30, 30);
  IF COALESCE(p_reviews_count, 0) < 3 THEN
    rating_component := rating_component * 0.5;
  END IF;

  completion_component := LEAST(COALESCE(p_projects_completed, 0) * 2.5, 25);
  reliability_component := -1 * LEAST(COALESCE(p_cancellations_count, 0) * 5, 25);

  IF COALESCE(p_avg_response_hours, 0) > 0 THEN
    speed_component := GREATEST(15 - (p_avg_response_hours / 4.0), 0);
  ELSE
    speed_component := 7.5;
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

CREATE TRIGGER trg_update_reputation
BEFORE INSERT OR UPDATE ON public.user_gamification
FOR EACH ROW
EXECUTE FUNCTION public.update_reputation_score();

-- Gamification triggers for projects, bids, reviews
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

CREATE TRIGGER update_user_gamification_updated_at
BEFORE UPDATE ON public.user_gamification
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Sync reputation on review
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

-- Public gamification function
CREATE OR REPLACE FUNCTION public.get_public_gamification(p_user_id uuid)
RETURNS TABLE(level text, badges text[], reputation_score numeric, points integer)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT g.level, g.badges, g.reputation_score, g.points
  FROM public.user_gamification g WHERE g.user_id = p_user_id;
$$;

-- ============================================================
-- MIGRATION 6: Contracts & Disputes & Subscriptions
-- ============================================================

CREATE TABLE public.contracts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  bid_id UUID NOT NULL REFERENCES public.bids(id) ON DELETE CASCADE,
  employer_id UUID NOT NULL,
  provider_id UUID NOT NULL,
  agreed_price NUMERIC NOT NULL,
  agreed_duration_days INTEGER NOT NULL,
  terms TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'cancelled', 'disputed')),
  signed_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  completed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
ALTER TABLE public.contracts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Contract parties can view" ON public.contracts FOR SELECT
  USING (auth.uid() = employer_id OR auth.uid() = provider_id OR has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "System can insert contracts" ON public.contracts FOR INSERT
  WITH CHECK (auth.uid() = employer_id);
CREATE POLICY "Parties can update contract" ON public.contracts FOR UPDATE
  USING (auth.uid() = employer_id OR auth.uid() = provider_id OR has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins can delete contracts" ON public.contracts FOR DELETE
  USING (public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.disputes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  contract_id UUID REFERENCES public.contracts(id) ON DELETE SET NULL,
  filed_by UUID NOT NULL,
  against_user UUID NOT NULL,
  reason TEXT NOT NULL,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'under_review', 'resolved', 'closed')),
  resolution TEXT,
  admin_notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
ALTER TABLE public.disputes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Dispute parties can view" ON public.disputes FOR SELECT
  USING (auth.uid() = filed_by OR auth.uid() = against_user OR has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Users can file disputes" ON public.disputes FOR INSERT
  WITH CHECK (auth.uid() = filed_by);
CREATE POLICY "Admins can update disputes" ON public.disputes FOR UPDATE
  USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Parties can update own disputes" ON public.disputes FOR UPDATE
  USING (auth.uid() = filed_by);
CREATE POLICY "Filers can delete open disputes" ON public.disputes FOR DELETE
  USING (auth.uid() = filed_by AND status = 'open');
CREATE POLICY "Admins can delete disputes" ON public.disputes FOR DELETE
  USING (public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.subscriptions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE,
  plan TEXT NOT NULL DEFAULT 'free' CHECK (plan IN ('free', 'pro', 'premium')),
  started_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  expires_at TIMESTAMP WITH TIME ZONE,
  is_active BOOLEAN NOT NULL DEFAULT true,
  features JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own subscription" ON public.subscriptions FOR SELECT
  USING (auth.uid() = user_id OR has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Users can insert own subscription" ON public.subscriptions FOR INSERT
  WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own subscription" ON public.subscriptions FOR UPDATE
  USING (auth.uid() = user_id OR has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins can delete subscriptions" ON public.subscriptions FOR DELETE
  USING (public.has_role(auth.uid(), 'admin'));

-- Auto-create contract when bid is accepted
CREATE OR REPLACE FUNCTION public.on_bid_accepted_create_contract()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF NEW.status = 'accepted' AND OLD.status != 'accepted' THEN
    INSERT INTO public.contracts (project_id, bid_id, employer_id, provider_id, agreed_price, agreed_duration_days)
    SELECT NEW.project_id, NEW.id, p.owner_id, NEW.bidder_id, NEW.price, NEW.duration_days
    FROM public.projects p WHERE p.id = NEW.project_id;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_bid_accepted_contract
  AFTER UPDATE ON public.bids
  FOR EACH ROW EXECUTE FUNCTION public.on_bid_accepted_create_contract();

-- Track cancellations in gamification
CREATE OR REPLACE FUNCTION public.on_project_cancelled_gamification()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF NEW.status = 'cancelled' AND OLD.status != 'cancelled' THEN
    UPDATE public.user_gamification SET
      cancellations_count = cancellations_count + 1,
      points = GREATEST(points - 15, 0),
      updated_at = now()
    WHERE user_id = NEW.owner_id;
    
    UPDATE public.user_gamification SET
      level = public.calculate_level(points),
      badges = public.calculate_badges(projects_published, bids_submitted, projects_completed, positive_reviews, points)
    WHERE user_id = NEW.owner_id;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_project_cancelled
  AFTER UPDATE ON public.projects
  FOR EACH ROW EXECUTE FUNCTION public.on_project_cancelled_gamification();

-- Enable realtime for contracts and disputes
ALTER PUBLICATION supabase_realtime ADD TABLE public.contracts;
ALTER PUBLICATION supabase_realtime ADD TABLE public.disputes;

-- ============================================================
-- MIGRATION 7: Profiles public view & security
-- ============================================================

CREATE VIEW public.profiles_public
WITH (security_invoker = on) AS
SELECT id, user_id, full_name, bio, location, avatar_url, skills,
       avg_rating, reviews_count, projects_count, bids_count, status, created_at
FROM public.profiles;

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

-- Profile visibility: authenticated can see all profiles, anon via view
CREATE POLICY "Users can view own profile" ON public.profiles FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Admins can view all profiles" ON public.profiles FOR SELECT USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Authenticated view profiles no phone" ON public.profiles FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins can update all profiles" ON public.profiles FOR UPDATE USING (has_role(auth.uid(), 'admin'::app_role));

-- ============================================================
-- MIGRATION 8: Direct Messages
-- ============================================================

CREATE TABLE public.direct_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id uuid NOT NULL,
  receiver_id uuid NOT NULL,
  content text NOT NULL,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.direct_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own direct messages" ON public.direct_messages FOR SELECT USING (auth.uid() = sender_id OR auth.uid() = receiver_id);
CREATE POLICY "Users can send direct messages" ON public.direct_messages FOR INSERT WITH CHECK (auth.uid() = sender_id);
CREATE POLICY "Users can update own received messages" ON public.direct_messages FOR UPDATE USING (auth.uid() = receiver_id);
CREATE POLICY "Admins can view all direct messages" ON public.direct_messages FOR SELECT USING (has_role(auth.uid(), 'admin'::app_role));

ALTER PUBLICATION supabase_realtime ADD TABLE public.direct_messages;

-- Notify on new direct message
CREATE OR REPLACE FUNCTION public.notify_on_direct_message()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  sender_name TEXT;
BEGIN
  SELECT full_name INTO sender_name FROM public.profiles WHERE user_id = NEW.sender_id;

  INSERT INTO public.notifications (user_id, title, body, link)
  VALUES (
    NEW.receiver_id,
    'رسالة جديدة من ' || COALESCE(sender_name, 'مستخدم'),
    LEFT(NEW.content, 100),
    '/messages?dm=' || NEW.sender_id
  );

  RETURN NEW;
END;
$$;

CREATE TRIGGER on_direct_message_notify
AFTER INSERT ON public.direct_messages
FOR EACH ROW
EXECUTE FUNCTION public.notify_on_direct_message();

-- ============================================================
-- MIGRATION 9: Blocked users, Message reports, Safety functions
-- ============================================================

CREATE TABLE public.blocked_users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  blocker_id uuid NOT NULL,
  blocked_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(blocker_id, blocked_id)
);
ALTER TABLE public.blocked_users ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own blocks" ON public.blocked_users FOR SELECT USING (auth.uid() = blocker_id);
CREATE POLICY "Users can block others" ON public.blocked_users FOR INSERT WITH CHECK (auth.uid() = blocker_id);
CREATE POLICY "Users can unblock" ON public.blocked_users FOR DELETE USING (auth.uid() = blocker_id);

CREATE TABLE public.message_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id uuid NOT NULL,
  reported_user_id uuid NOT NULL,
  message_id uuid,
  message_type text NOT NULL DEFAULT 'direct',
  reason text NOT NULL,
  details text,
  status text NOT NULL DEFAULT 'pending',
  admin_notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.message_reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can create reports" ON public.message_reports FOR INSERT WITH CHECK (auth.uid() = reporter_id);
CREATE POLICY "Users can view own reports" ON public.message_reports FOR SELECT USING (auth.uid() = reporter_id);
CREATE POLICY "Admins can view all reports" ON public.message_reports FOR SELECT USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins can update reports" ON public.message_reports FOR UPDATE USING (has_role(auth.uid(), 'admin'::app_role));

-- Daily message limit (50/day), skip for admins
CREATE OR REPLACE FUNCTION public.check_daily_message_limit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  msg_count INTEGER;
BEGIN
  IF public.has_role(NEW.sender_id, 'admin') THEN
    RETURN NEW;
  END IF;

  SELECT COUNT(*) INTO msg_count
  FROM public.direct_messages
  WHERE sender_id = NEW.sender_id
    AND created_at > now() - interval '24 hours';

  IF msg_count >= 50 THEN
    RAISE EXCEPTION 'Daily message limit reached (50 messages per day)';
  END IF;

  RETURN NEW;
END;
$function$;

CREATE TRIGGER enforce_daily_message_limit
BEFORE INSERT ON public.direct_messages
FOR EACH ROW
EXECUTE FUNCTION public.check_daily_message_limit();

-- Account age check (24h minimum), skip for admins
CREATE OR REPLACE FUNCTION public.check_account_age_for_messaging()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  account_created timestamptz;
BEGIN
  IF public.has_role(NEW.sender_id, 'admin') THEN
    RETURN NEW;
  END IF;

  SELECT created_at INTO account_created
  FROM auth.users
  WHERE id = NEW.sender_id;

  IF account_created > now() - interval '24 hours' THEN
    RAISE EXCEPTION 'Account must be at least 24 hours old to send messages';
  END IF;

  RETURN NEW;
END;
$function$;

CREATE TRIGGER enforce_account_age_messaging
BEFORE INSERT ON public.direct_messages
FOR EACH ROW
EXECUTE FUNCTION public.check_account_age_for_messaging();

-- Block check before message, skip for admins
CREATE OR REPLACE FUNCTION public.check_blocked_before_message()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF public.has_role(NEW.sender_id, 'admin') THEN
    RETURN NEW;
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.blocked_users
    WHERE (blocker_id = NEW.receiver_id AND blocked_id = NEW.sender_id)
  ) THEN
    RAISE EXCEPTION 'You are blocked by this user';
  END IF;

  RETURN NEW;
END;
$function$;

CREATE TRIGGER enforce_block_check
BEFORE INSERT ON public.direct_messages
FOR EACH ROW
EXECUTE FUNCTION public.check_blocked_before_message();

-- Content filter (no links/phones), skip for admins
CREATE OR REPLACE FUNCTION public.filter_message_content()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF public.has_role(NEW.sender_id, 'admin') THEN
    RETURN NEW;
  END IF;

  IF NEW.content ~* '(https?://|www\.|\.com|\.net|\.org|\.io|t\.me|wa\.me)' THEN
    RAISE EXCEPTION 'Links are not allowed in messages';
  END IF;

  IF NEW.content ~ '\d{7,}' THEN
    RAISE EXCEPTION 'Phone numbers are not allowed in messages';
  END IF;

  IF NEW.content ~* '(\+?\d{1,3}[-.\s]?\d{3,4}[-.\s]?\d{3,4}[-.\s]?\d{0,4})' THEN
    IF length(regexp_replace(NEW.content, '[^0-9]', '', 'g')) >= 8 THEN
      RAISE EXCEPTION 'Phone numbers are not allowed in messages';
    END IF;
  END IF;

  RETURN NEW;
END;
$function$;

CREATE TRIGGER enforce_content_filter
BEFORE INSERT ON public.direct_messages
FOR EACH ROW
EXECUTE FUNCTION public.filter_message_content();

-- ============================================================
-- MIGRATION 10: Jobs system
-- ============================================================

CREATE TABLE public.jobs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  employer_id UUID NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  location TEXT,
  salary_min NUMERIC,
  salary_max NUMERIC,
  job_type TEXT NOT NULL DEFAULT 'full_time',
  category TEXT NOT NULL DEFAULT 'عام',
  requirements TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE TABLE public.job_applications (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  job_id UUID NOT NULL REFERENCES public.jobs(id) ON DELETE CASCADE,
  applicant_id UUID NOT NULL,
  message TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(job_id, applicant_id)
);

ALTER TABLE public.jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_applications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Active jobs viewable by everyone" ON public.jobs FOR SELECT USING (is_active = true);
CREATE POLICY "Employers can view own jobs" ON public.jobs FOR SELECT USING (auth.uid() = employer_id);
CREATE POLICY "Employers can create jobs" ON public.jobs FOR INSERT WITH CHECK (auth.uid() = employer_id);
CREATE POLICY "Employers can update own jobs" ON public.jobs FOR UPDATE USING (auth.uid() = employer_id);
CREATE POLICY "Employers can delete own jobs" ON public.jobs FOR DELETE USING (auth.uid() = employer_id);
CREATE POLICY "Admins can view all jobs" ON public.jobs FOR SELECT USING (has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can update jobs" ON public.jobs FOR UPDATE USING (has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can delete jobs" ON public.jobs FOR DELETE USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Applicants can view own applications" ON public.job_applications FOR SELECT USING (auth.uid() = applicant_id);
CREATE POLICY "Job owners can view applications" ON public.job_applications FOR SELECT USING (auth.uid() IN (SELECT employer_id FROM public.jobs WHERE id = job_applications.job_id));
CREATE POLICY "Users can apply" ON public.job_applications FOR INSERT WITH CHECK (auth.uid() = applicant_id);
CREATE POLICY "Applicants can delete own pending" ON public.job_applications FOR DELETE USING (auth.uid() = applicant_id AND status = 'pending');
CREATE POLICY "Job owners can update applications" ON public.job_applications FOR UPDATE USING (auth.uid() IN (SELECT employer_id FROM public.jobs WHERE id = job_applications.job_id));
CREATE POLICY "Admins can view all applications" ON public.job_applications FOR SELECT USING (has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can update job applications" ON public.job_applications FOR UPDATE USING (has_role(auth.uid(), 'admin'::app_role));

CREATE TRIGGER update_jobs_updated_at BEFORE UPDATE ON public.jobs FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================================
-- DONE! All tables, functions, triggers, policies and storage created.
-- ============================================================
