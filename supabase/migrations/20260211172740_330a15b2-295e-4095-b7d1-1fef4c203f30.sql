
-- 1. Contracts table (smart contracts between parties)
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

-- 2. Disputes table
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

-- 3. Subscriptions table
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

-- 4. Auto-create contract when bid is accepted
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

-- 5. Track cancellations in gamification
CREATE OR REPLACE FUNCTION public.on_project_cancelled_gamification()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF NEW.status = 'cancelled' AND OLD.status != 'cancelled' THEN
    UPDATE public.user_gamification SET
      cancellations_count = cancellations_count + 1,
      points = GREATEST(points - 15, 0),
      updated_at = now()
    WHERE user_id = NEW.owner_id;
    
    -- Recalculate level and badges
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

-- 6. AI review field on projects
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS ai_review_score NUMERIC DEFAULT NULL;
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS ai_review_notes TEXT DEFAULT NULL;

-- Enable realtime for contracts and disputes
ALTER PUBLICATION supabase_realtime ADD TABLE public.contracts;
ALTER PUBLICATION supabase_realtime ADD TABLE public.disputes;
