
-- Add approval column to projects
ALTER TABLE public.projects ADD COLUMN is_approved boolean NOT NULL DEFAULT false;

-- Drop the old public SELECT policy
DROP POLICY IF EXISTS "Projects are viewable by everyone" ON public.projects;

-- Approved projects are visible to everyone
CREATE POLICY "Approved projects are viewable by everyone"
ON public.projects FOR SELECT
USING (is_approved = true);

-- Owners can see their own projects (even unapproved)
CREATE POLICY "Owners can view own projects"
ON public.projects FOR SELECT
TO authenticated
USING (auth.uid() = owner_id);

-- Admins can see all projects
CREATE POLICY "Admins can view all projects"
ON public.projects FOR SELECT
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));
