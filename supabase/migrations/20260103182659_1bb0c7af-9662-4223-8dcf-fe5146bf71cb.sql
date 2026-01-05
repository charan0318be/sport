-- CMS Content table for editable pages
CREATE TABLE public.cms_content (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  page_key text NOT NULL UNIQUE,
  title text NOT NULL,
  content jsonb NOT NULL DEFAULT '{}',
  updated_by uuid,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.cms_content ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view CMS content" ON public.cms_content
  FOR SELECT USING (true);

CREATE POLICY "Admins can manage CMS content" ON public.cms_content
  FOR ALL USING (has_role(auth.uid(), 'admin'));

-- Employees table for attendance tracking
CREATE TABLE public.employees (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  email text NOT NULL,
  position text,
  department text,
  annual_leave_balance integer NOT NULL DEFAULT 20,
  sick_leave_balance integer NOT NULL DEFAULT 10,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.employees ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage employees" ON public.employees
  FOR ALL USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Users can view own employee record" ON public.employees
  FOR SELECT USING (auth.uid() = user_id);

-- Attendance records table
CREATE TABLE public.attendance (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  employee_id uuid NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  date date NOT NULL,
  clock_in timestamp with time zone,
  clock_out timestamp with time zone,
  status text NOT NULL DEFAULT 'present',
  notes text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE(employee_id, date)
);

ALTER TABLE public.attendance ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage attendance" ON public.attendance
  FOR ALL USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Employees can view own attendance" ON public.attendance
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.employees WHERE id = employee_id AND user_id = auth.uid())
  );

-- Leave requests table
CREATE TABLE public.leave_requests (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  employee_id uuid NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  leave_type text NOT NULL DEFAULT 'annual',
  start_date date NOT NULL,
  end_date date NOT NULL,
  days_count integer NOT NULL,
  reason text,
  status text NOT NULL DEFAULT 'pending',
  approved_by uuid,
  approved_at timestamp with time zone,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.leave_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage leave requests" ON public.leave_requests
  FOR ALL USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Employees can view own leave requests" ON public.leave_requests
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.employees WHERE id = employee_id AND user_id = auth.uid())
  );

CREATE POLICY "Employees can create own leave requests" ON public.leave_requests
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM public.employees WHERE id = employee_id AND user_id = auth.uid())
  );

-- Notifications table
CREATE TABLE public.notifications (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  title text NOT NULL,
  message text NOT NULL,
  type text NOT NULL DEFAULT 'info',
  is_read boolean NOT NULL DEFAULT false,
  link text,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own notifications" ON public.notifications
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update own notifications" ON public.notifications
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Admins can manage all notifications" ON public.notifications
  FOR ALL USING (has_role(auth.uid(), 'admin'));

-- Triggers for updated_at
CREATE TRIGGER update_cms_content_updated_at
  BEFORE UPDATE ON public.cms_content
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_employees_updated_at
  BEFORE UPDATE ON public.employees
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_attendance_updated_at
  BEFORE UPDATE ON public.attendance
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_leave_requests_updated_at
  BEFORE UPDATE ON public.leave_requests
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Insert default CMS content
INSERT INTO public.cms_content (page_key, title, content) VALUES
('about', 'About Us', '{"hero_title": "About Footfall Sports", "hero_subtitle": "Your Premier Sports Facility", "sections": [{"title": "Our Story", "content": "Founded with a passion for sports and community, Footfall Sports has been serving athletes of all levels. We provide world-class facilities and coaching to help you achieve your goals."}, {"title": "Our Mission", "content": "To create an inclusive environment where everyone can enjoy sports, improve their skills, and build lasting connections."}, {"title": "Our Vision", "content": "To be the leading sports facility in the region, known for excellence in service, facilities, and community engagement."}]}'),
('contact', 'Contact Us', '{"hero_title": "Get in Touch", "hero_subtitle": "We would love to hear from you", "address": "123 Sports Avenue, Athletic City, AC 12345", "phone": "+1 (555) 123-4567", "email": "info@footfallsports.com", "hours": "Monday - Friday: 6AM - 10PM\nSaturday - Sunday: 7AM - 9PM"}');