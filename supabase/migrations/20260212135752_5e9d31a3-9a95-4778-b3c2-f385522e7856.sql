
-- 1. Blocked users table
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

-- 2. Message reports table
CREATE TABLE public.message_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id uuid NOT NULL,
  reported_user_id uuid NOT NULL,
  message_id uuid,
  message_type text NOT NULL DEFAULT 'direct', -- 'direct' or 'project'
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

-- 3. Function to check daily message limit (50/day)
CREATE OR REPLACE FUNCTION public.check_daily_message_limit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  msg_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO msg_count
  FROM public.direct_messages
  WHERE sender_id = NEW.sender_id
    AND created_at > now() - interval '24 hours';

  IF msg_count >= 50 THEN
    RAISE EXCEPTION 'Daily message limit reached (50 messages per day)';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER enforce_daily_message_limit
BEFORE INSERT ON public.direct_messages
FOR EACH ROW
EXECUTE FUNCTION public.check_daily_message_limit();

-- 4. Function to check account age (24h minimum)
CREATE OR REPLACE FUNCTION public.check_account_age_for_messaging()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  account_created timestamptz;
BEGIN
  SELECT created_at INTO account_created
  FROM auth.users
  WHERE id = NEW.sender_id;

  IF account_created > now() - interval '24 hours' THEN
    RAISE EXCEPTION 'Account must be at least 24 hours old to send messages';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER enforce_account_age_messaging
BEFORE INSERT ON public.direct_messages
FOR EACH ROW
EXECUTE FUNCTION public.check_account_age_for_messaging();

-- 5. Function to block messages from blocked users
CREATE OR REPLACE FUNCTION public.check_blocked_before_message()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM public.blocked_users
    WHERE (blocker_id = NEW.receiver_id AND blocked_id = NEW.sender_id)
  ) THEN
    RAISE EXCEPTION 'You are blocked by this user';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER enforce_block_check
BEFORE INSERT ON public.direct_messages
FOR EACH ROW
EXECUTE FUNCTION public.check_blocked_before_message();

-- 6. Function to filter links and phone numbers
CREATE OR REPLACE FUNCTION public.filter_message_content()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  -- Check for URLs
  IF NEW.content ~* '(https?://|www\.|\.com|\.net|\.org|\.io|t\.me|wa\.me)' THEN
    RAISE EXCEPTION 'Links are not allowed in messages';
  END IF;

  -- Check for phone numbers (sequences of 7+ digits)
  IF NEW.content ~ '\d{7,}' THEN
    RAISE EXCEPTION 'Phone numbers are not allowed in messages';
  END IF;

  -- Check for phone patterns like 01x-xxxx-xxxx or +20xxxxxxxxx
  IF NEW.content ~* '(\+?\d{1,3}[-.\s]?\d{3,4}[-.\s]?\d{3,4}[-.\s]?\d{0,4})' THEN
    IF length(regexp_replace(NEW.content, '[^0-9]', '', 'g')) >= 8 THEN
      RAISE EXCEPTION 'Phone numbers are not allowed in messages';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER enforce_content_filter
BEFORE INSERT ON public.direct_messages
FOR EACH ROW
EXECUTE FUNCTION public.filter_message_content();
