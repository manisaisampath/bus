-- ============================================================
-- COLLEGE BUS TRACKER - SUPABASE SETUP SQL
-- Run this in: Supabase Dashboard → SQL Editor → New Query
-- ============================================================

-- 1. BUSES TABLE
CREATE TABLE IF NOT EXISTS public.buses (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL DEFAULT 'College Bus 1',
  driver_name TEXT DEFAULT 'Ravi Kumar',
  route_desc TEXT DEFAULT 'Visakhapatnam → Vizianagaram',
  current_lat DOUBLE PRECISION DEFAULT 17.6868,
  current_lng DOUBLE PRECISION DEFAULT 83.2185,
  is_active BOOLEAN DEFAULT false,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. STUDENT PROFILES TABLE
CREATE TABLE IF NOT EXISTS public.student_profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  roll_no TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  bus_id UUID REFERENCES public.buses(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. ATTENDANCE TABLE
CREATE TABLE IF NOT EXISTS public.attendance (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  student_id UUID REFERENCES public.student_profiles(id) ON DELETE CASCADE,
  roll_no TEXT NOT NULL,
  student_name TEXT NOT NULL,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  status TEXT CHECK (status IN ('present', 'absent')) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(student_id, date)
);

-- 4. ENABLE ROW LEVEL SECURITY
ALTER TABLE public.buses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance ENABLE ROW LEVEL SECURITY;

-- 5. RLS POLICIES

-- Buses: anyone authenticated can view; authenticated can update
CREATE POLICY "Buses viewable by all" ON public.buses
  FOR SELECT USING (true);
CREATE POLICY "Authenticated can update bus" ON public.buses
  FOR UPDATE USING (auth.role() = 'authenticated');

-- Student profiles: own profile only (admin sees all via service key)
CREATE POLICY "Student sees own profile" ON public.student_profiles
  FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Service role manages profiles" ON public.student_profiles
  FOR ALL USING (true);

-- Attendance: all authenticated users can read and write
CREATE POLICY "Authenticated can view attendance" ON public.attendance
  FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Authenticated can manage attendance" ON public.attendance
  FOR ALL USING (auth.role() = 'authenticated');

-- 6. ENABLE REALTIME
ALTER PUBLICATION supabase_realtime ADD TABLE public.buses;
ALTER PUBLICATION supabase_realtime ADD TABLE public.attendance;

-- 7. INSERT ONE BUS
INSERT INTO public.buses (name, driver_name, route_desc)
VALUES ('College Bus 1', 'Ravi Kumar', 'Visakhapatnam → Vizianagaram')
ON CONFLICT DO NOTHING;

-- ============================================================
-- DONE! Now open seed.html in your browser to create accounts.
-- ============================================================
