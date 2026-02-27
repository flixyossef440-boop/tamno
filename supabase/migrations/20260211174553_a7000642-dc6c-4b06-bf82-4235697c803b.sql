
-- FIX CRITICAL: Prevent admin role assignment from client signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  user_role app_role;
BEGIN
  -- Extract role but NEVER allow admin from signup
  user_role := COALESCE((NEW.raw_user_meta_data->>'role')::app_role, 'employer');
  IF user_role = 'admin' THEN
    user_role := 'employer';
  END IF;

  INSERT INTO public.profiles (user_id, full_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', ''));

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, user_role);

  RETURN NEW;
END;
$$;
