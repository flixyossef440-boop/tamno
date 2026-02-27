
-- Create direct_messages table for 1-on-1 chat
CREATE TABLE public.direct_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id uuid NOT NULL,
  receiver_id uuid NOT NULL,
  content text NOT NULL,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.direct_messages ENABLE ROW LEVEL SECURITY;

-- Sender and receiver can view their messages
CREATE POLICY "Users can view own direct messages"
ON public.direct_messages FOR SELECT
USING (auth.uid() = sender_id OR auth.uid() = receiver_id);

-- Users can send messages
CREATE POLICY "Users can send direct messages"
ON public.direct_messages FOR INSERT
WITH CHECK (auth.uid() = sender_id);

-- Receiver can mark as read
CREATE POLICY "Users can update own received messages"
ON public.direct_messages FOR UPDATE
USING (auth.uid() = receiver_id);

-- Admins can view all
CREATE POLICY "Admins can view all direct messages"
ON public.direct_messages FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));

-- Enable realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.direct_messages;
