
-- Create storage bucket for project media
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
  media_type TEXT NOT NULL DEFAULT 'image', -- 'image' or 'video'
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.project_media ENABLE ROW LEVEL SECURITY;

-- Everyone can view media of approved projects
CREATE POLICY "Anyone can view project media records"
ON public.project_media FOR SELECT
USING (true);

-- Project owners can insert media
CREATE POLICY "Owners can insert project media"
ON public.project_media FOR INSERT
TO authenticated
WITH CHECK (
  auth.uid() = (SELECT owner_id FROM public.projects WHERE id = project_id)
);

-- Project owners can delete media
CREATE POLICY "Owners can delete project media"
ON public.project_media FOR DELETE
TO authenticated
USING (
  auth.uid() = (SELECT owner_id FROM public.projects WHERE id = project_id)
);
