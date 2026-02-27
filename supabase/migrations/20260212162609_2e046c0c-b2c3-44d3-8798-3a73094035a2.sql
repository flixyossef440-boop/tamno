
-- Allow admins to update bids (accept/reject)
CREATE POLICY "Admins can update bids"
ON public.bids
FOR UPDATE
USING (public.has_role(auth.uid(), 'admin'::app_role));
