
-- Update check_daily_message_limit to skip for admins
CREATE OR REPLACE FUNCTION public.check_daily_message_limit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  msg_count INTEGER;
BEGIN
  -- Skip limit for admins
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

-- Update check_account_age_for_messaging to skip for admins
CREATE OR REPLACE FUNCTION public.check_account_age_for_messaging()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  account_created timestamptz;
BEGIN
  -- Skip for admins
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

-- Update filter_message_content to skip for admins
CREATE OR REPLACE FUNCTION public.filter_message_content()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  -- Skip filter for admins
  IF public.has_role(NEW.sender_id, 'admin') THEN
    RETURN NEW;
  END IF;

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
$function$;

-- Update check_blocked_before_message to skip for admins
CREATE OR REPLACE FUNCTION public.check_blocked_before_message()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  -- Skip for admins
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
