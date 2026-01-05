-- Create CRM notes table for tracking member interactions
CREATE TABLE public.member_notes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  member_id UUID NOT NULL,
  admin_id UUID NOT NULL,
  note_type TEXT NOT NULL DEFAULT 'general',
  content TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.member_notes ENABLE ROW LEVEL SECURITY;

-- Only admins can manage notes
CREATE POLICY "Admins can manage member notes"
ON public.member_notes
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

-- Create trigger for updated_at
CREATE TRIGGER update_member_notes_updated_at
BEFORE UPDATE ON public.member_notes
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Create member tags table for segmentation
CREATE TABLE public.member_tags (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  color TEXT NOT NULL DEFAULT '#10b981',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.member_tags ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage tags"
ON public.member_tags
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Anyone can view tags"
ON public.member_tags
FOR SELECT
USING (true);

-- Create junction table for member-tag relationships
CREATE TABLE public.member_tag_assignments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  member_id UUID NOT NULL,
  tag_id UUID NOT NULL REFERENCES public.member_tags(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(member_id, tag_id)
);

ALTER TABLE public.member_tag_assignments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage tag assignments"
ON public.member_tag_assignments
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

-- Insert default tags
INSERT INTO public.member_tags (name, color) VALUES
  ('VIP', '#eab308'),
  ('New Member', '#3b82f6'),
  ('At Risk', '#ef4444'),
  ('Regular', '#10b981'),
  ('Inactive', '#6b7280');