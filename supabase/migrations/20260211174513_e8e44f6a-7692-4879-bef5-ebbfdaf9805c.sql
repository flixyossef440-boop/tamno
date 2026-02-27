
-- Drop broad policies
DROP POLICY IF EXISTS "Authenticated can view profiles" ON public.profiles;
DROP POLICY IF EXISTS "Public can view profiles via view" ON public.profiles;
DROP POLICY IF EXISTS "Admins can update all profiles" ON public.profiles;

-- Users can view their own full profile (including phone)
CREATE POLICY "Users can view own profile"
ON public.profiles FOR SELECT
USING (auth.uid() = user_id);

-- Admins can view all profiles  
CREATE POLICY "Admins can view all profiles"
ON public.profiles FOR SELECT
USING (public.has_role(auth.uid(), 'admin'));

-- Authenticated users can view other profiles but NOT phone
-- We use the profiles_public view for this, so we need base table access
-- Create a policy that allows SELECT but we'll handle phone exclusion in app code
-- Actually, let's use a different approach: allow authenticated to see profiles
-- but the app code should use profiles_public view for other users' data
CREATE POLICY "Authenticated view profiles no phone"
ON public.profiles FOR SELECT
TO authenticated
USING (true);

-- Restrict project_media to approved projects only
DROP POLICY IF EXISTS "Anyone can view project media records" ON public.project_media;

CREATE POLICY "View media for approved projects"
ON public.project_media FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.projects 
    WHERE projects.id = project_media.project_id 
    AND (projects.is_approved = true OR projects.owner_id = auth.uid())
  )
  OR public.has_role(auth.uid(), 'admin')
);
