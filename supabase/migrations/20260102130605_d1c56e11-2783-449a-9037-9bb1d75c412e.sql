
-- Create app_role enum
CREATE TYPE public.app_role AS ENUM ('admin', 'moderator', 'user');

-- Create profiles table
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  full_name TEXT,
  phone TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create user_roles table (separate from profiles for security)
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role app_role NOT NULL DEFAULT 'user',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);

-- Create sports table
CREATE TABLE public.sports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  image_url TEXT,
  hourly_rate DECIMAL(10,2) NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create courts table
CREATE TABLE public.courts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sport_id UUID REFERENCES public.sports(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  capacity INTEGER DEFAULT 10,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create membership_plans table
CREATE TABLE public.membership_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  duration_months INTEGER NOT NULL DEFAULT 1,
  price DECIMAL(10,2) NOT NULL,
  features JSONB DEFAULT '[]',
  is_popular BOOLEAN NOT NULL DEFAULT false,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create user_memberships table
CREATE TABLE public.user_memberships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  plan_id UUID REFERENCES public.membership_plans(id) ON DELETE SET NULL,
  start_date DATE NOT NULL DEFAULT CURRENT_DATE,
  end_date DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'expired', 'cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create bookings table
CREATE TABLE public.bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  court_id UUID REFERENCES public.courts(id) ON DELETE SET NULL,
  booking_date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  total_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'cancelled', 'completed')),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.courts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.membership_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;

-- Security definer function to check roles
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

-- Function to handle new user creation
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (NEW.id, NEW.email, NEW.raw_user_meta_data ->> 'full_name');
  
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'user');
  
  RETURN NEW;
END;
$$;

-- Trigger for new user creation
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Triggers for updated_at
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_sports_updated_at BEFORE UPDATE ON public.sports FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_courts_updated_at BEFORE UPDATE ON public.courts FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_membership_plans_updated_at BEFORE UPDATE ON public.membership_plans FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_user_memberships_updated_at BEFORE UPDATE ON public.user_memberships FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_bookings_updated_at BEFORE UPDATE ON public.bookings FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- RLS Policies for profiles
CREATE POLICY "Users can view own profile" ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Admins can view all profiles" ON public.profiles FOR SELECT USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can update all profiles" ON public.profiles FOR UPDATE USING (public.has_role(auth.uid(), 'admin'));

-- RLS Policies for user_roles (only admins can manage)
CREATE POLICY "Users can view own role" ON public.user_roles FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Admins can view all roles" ON public.user_roles FOR SELECT USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can manage roles" ON public.user_roles FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- RLS Policies for sports (public read, admin write)
CREATE POLICY "Anyone can view active sports" ON public.sports FOR SELECT USING (is_active = true);
CREATE POLICY "Admins can manage sports" ON public.sports FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- RLS Policies for courts (public read, admin write)
CREATE POLICY "Anyone can view active courts" ON public.courts FOR SELECT USING (is_active = true);
CREATE POLICY "Admins can manage courts" ON public.courts FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- RLS Policies for membership_plans (public read, admin write)
CREATE POLICY "Anyone can view active plans" ON public.membership_plans FOR SELECT USING (is_active = true);
CREATE POLICY "Admins can manage plans" ON public.membership_plans FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- RLS Policies for user_memberships
CREATE POLICY "Users can view own memberships" ON public.user_memberships FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create own memberships" ON public.user_memberships FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Admins can manage all memberships" ON public.user_memberships FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- RLS Policies for bookings
CREATE POLICY "Users can view own bookings" ON public.bookings FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create own bookings" ON public.bookings FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own bookings" ON public.bookings FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Admins can manage all bookings" ON public.bookings FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- Insert default sports data
INSERT INTO public.sports (name, description, hourly_rate, image_url) VALUES
('Football Turf', 'Premium artificial turf for 5-a-side and 7-a-side matches', 1500, 'https://images.unsplash.com/photo-1551958219-acbc608c6377?w=800'),
('Cricket Nets', 'Professional cricket practice nets with bowling machine', 800, 'https://images.unsplash.com/photo-1531415074968-036ba1b575da?w=800'),
('Badminton', 'Indoor badminton courts with professional flooring', 500, 'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?w=800'),
('Swimming', 'Olympic-size swimming pool with trained lifeguards', 600, 'https://images.unsplash.com/photo-1519315901367-f34ff9154487?w=800'),
('Table Tennis', 'Competition-grade TT tables in air-conditioned hall', 300, 'https://images.unsplash.com/photo-1534158914592-062992fbe900?w=800'),
('Basketball', 'Full-size indoor basketball court', 1200, 'https://images.unsplash.com/photo-1546519638-68e109498ffc?w=800');

-- Insert default courts
INSERT INTO public.courts (sport_id, name, capacity) 
SELECT id, 'Court 1', 14 FROM public.sports WHERE name = 'Football Turf'
UNION ALL
SELECT id, 'Court 2', 14 FROM public.sports WHERE name = 'Football Turf'
UNION ALL
SELECT id, 'Net 1', 4 FROM public.sports WHERE name = 'Cricket Nets'
UNION ALL
SELECT id, 'Net 2', 4 FROM public.sports WHERE name = 'Cricket Nets'
UNION ALL
SELECT id, 'Net 3', 4 FROM public.sports WHERE name = 'Cricket Nets'
UNION ALL
SELECT id, 'Court A', 4 FROM public.sports WHERE name = 'Badminton'
UNION ALL
SELECT id, 'Court B', 4 FROM public.sports WHERE name = 'Badminton'
UNION ALL
SELECT id, 'Court C', 4 FROM public.sports WHERE name = 'Badminton'
UNION ALL
SELECT id, 'Main Pool', 20 FROM public.sports WHERE name = 'Swimming'
UNION ALL
SELECT id, 'Table 1', 4 FROM public.sports WHERE name = 'Table Tennis'
UNION ALL
SELECT id, 'Table 2', 4 FROM public.sports WHERE name = 'Table Tennis'
UNION ALL
SELECT id, 'Main Court', 10 FROM public.sports WHERE name = 'Basketball';

-- Insert default membership plans
INSERT INTO public.membership_plans (name, description, duration_months, price, features, is_popular) VALUES
('Basic', 'Perfect for beginners', 1, 1999, '["Access to all facilities", "2 bookings per week", "Locker access", "Basic fitness assessment"]', false),
('Pro', 'Most popular choice', 3, 4999, '["Unlimited facility access", "Priority booking", "Personal locker", "Monthly fitness assessment", "10% discount on coaching", "Guest passes (2/month)"]', true),
('Elite', 'For serious athletes', 12, 14999, '["24/7 VIP access", "Unlimited priority booking", "Premium locker room", "Weekly fitness coaching", "25% discount on all services", "Unlimited guest passes", "Free tournament entry", "Exclusive member events"]', false);
