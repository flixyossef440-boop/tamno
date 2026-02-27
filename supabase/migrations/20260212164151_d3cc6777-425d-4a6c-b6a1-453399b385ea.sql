
-- Create jobs table
CREATE TABLE public.jobs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  employer_id UUID NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  location TEXT,
  salary_min NUMERIC,
  salary_max NUMERIC,
  job_type TEXT NOT NULL DEFAULT 'full_time', -- full_time, part_time, contract, freelance
  category TEXT NOT NULL DEFAULT 'عام',
  requirements TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create job applications table
CREATE TABLE public.job_applications (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  job_id UUID NOT NULL REFERENCES public.jobs(id) ON DELETE CASCADE,
  applicant_id UUID NOT NULL,
  message TEXT,
  status TEXT NOT NULL DEFAULT 'pending', -- pending, accepted, rejected
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(job_id, applicant_id)
);

-- Enable RLS
ALTER TABLE public.jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_applications ENABLE ROW LEVEL SECURITY;

-- Jobs policies
CREATE POLICY "Active jobs viewable by everyone" ON public.jobs FOR SELECT USING (is_active = true);
CREATE POLICY "Employers can view own jobs" ON public.jobs FOR SELECT USING (auth.uid() = employer_id);
CREATE POLICY "Employers can create jobs" ON public.jobs FOR INSERT WITH CHECK (auth.uid() = employer_id);
CREATE POLICY "Employers can update own jobs" ON public.jobs FOR UPDATE USING (auth.uid() = employer_id);
CREATE POLICY "Employers can delete own jobs" ON public.jobs FOR DELETE USING (auth.uid() = employer_id);
CREATE POLICY "Admins can view all jobs" ON public.jobs FOR SELECT USING (has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can update jobs" ON public.jobs FOR UPDATE USING (has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can delete jobs" ON public.jobs FOR DELETE USING (has_role(auth.uid(), 'admin'));

-- Job applications policies
CREATE POLICY "Applicants can view own applications" ON public.job_applications FOR SELECT USING (auth.uid() = applicant_id);
CREATE POLICY "Job owners can view applications" ON public.job_applications FOR SELECT USING (auth.uid() IN (SELECT employer_id FROM public.jobs WHERE id = job_applications.job_id));
CREATE POLICY "Users can apply" ON public.job_applications FOR INSERT WITH CHECK (auth.uid() = applicant_id);
CREATE POLICY "Applicants can delete own pending" ON public.job_applications FOR DELETE USING (auth.uid() = applicant_id AND status = 'pending');
CREATE POLICY "Job owners can update applications" ON public.job_applications FOR UPDATE USING (auth.uid() IN (SELECT employer_id FROM public.jobs WHERE id = job_applications.job_id));
CREATE POLICY "Admins can view all applications" ON public.job_applications FOR SELECT USING (has_role(auth.uid(), 'admin'));

-- Trigger for updated_at
CREATE TRIGGER update_jobs_updated_at BEFORE UPDATE ON public.jobs FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
