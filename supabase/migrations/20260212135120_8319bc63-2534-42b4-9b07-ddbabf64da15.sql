
-- Create a function to notify on new direct message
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

-- Create trigger
CREATE TRIGGER on_direct_message_notify
AFTER INSERT ON public.direct_messages
FOR EACH ROW
EXECUTE FUNCTION public.notify_on_direct_message();
