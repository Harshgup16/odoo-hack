-- =============================================
-- DAYFLOW HRMS — Full Database Schema
-- =============================================

-- 1. PROFILES
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  employee_id TEXT UNIQUE NOT NULL,
  email TEXT NOT NULL,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin', 'employee')) DEFAULT 'employee',
  avatar_url TEXT,
  phone TEXT,
  address TEXT,
  department TEXT,
  designation TEXT,
  manager_id UUID REFERENCES public.profiles(id),
  date_of_joining DATE,
  location TEXT,
  about TEXT,
  skills TEXT[],
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 2. ATTENDANCE
CREATE TABLE IF NOT EXISTS public.attendance (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  check_in TIMESTAMPTZ,
  check_out TIMESTAMPTZ,
  status TEXT DEFAULT 'present' CHECK (status IN ('present', 'absent', 'half-day', 'leave')),
  work_hours NUMERIC(5,2) DEFAULT 0,
  extra_hours NUMERIC(5,2) DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(employee_id, date)
);

-- 3. LEAVE REQUESTS
CREATE TABLE IF NOT EXISTS public.leave_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  leave_type TEXT NOT NULL CHECK (leave_type IN ('paid', 'sick', 'unpaid')),
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  remarks TEXT,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  admin_comment TEXT,
  reviewed_by UUID REFERENCES public.profiles(id),
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 4. LEAVE BALANCES
CREATE TABLE IF NOT EXISTS public.leave_balances (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  leave_type TEXT NOT NULL CHECK (leave_type IN ('paid', 'sick', 'unpaid')),
  total_days INTEGER DEFAULT 0,
  used_days INTEGER DEFAULT 0,
  year INTEGER DEFAULT EXTRACT(YEAR FROM now())::INTEGER,
  UNIQUE(employee_id, leave_type, year)
);

-- 5. SALARY STRUCTURE
CREATE TABLE IF NOT EXISTS public.salary (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  monthly_wage NUMERIC(12,2) DEFAULT 0,
  basic_salary_pct NUMERIC(5,2) DEFAULT 50,
  hra_pct NUMERIC(5,2) DEFAULT 50,
  standard_allowance_pct NUMERIC(5,2) DEFAULT 16.67,
  performance_bonus_pct NUMERIC(5,2) DEFAULT 0,
  lta_pct NUMERIC(5,2) DEFAULT 0,
  employee_pf NUMERIC(12,2) DEFAULT 0,
  employer_pf NUMERIC(12,2) DEFAULT 0,
  professional_tax NUMERIC(12,2) DEFAULT 200,
  working_days_per_week INTEGER DEFAULT 5,
  break_time_minutes INTEGER DEFAULT 60,
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(employee_id)
);

-- 6. HOLIDAYS
CREATE TABLE IF NOT EXISTS public.holidays (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  date DATE NOT NULL,
  year INTEGER DEFAULT EXTRACT(YEAR FROM now())::INTEGER
);

-- 7. DOCUMENTS
CREATE TABLE IF NOT EXISTS public.documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  file_url TEXT NOT NULL,
  uploaded_at TIMESTAMPTZ DEFAULT now()
);

-- =============================================
-- TRIGGERS
-- =============================================

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS profiles_updated_at ON public.profiles;
CREATE TRIGGER profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Auto-create profile on auth signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  v_emp_id TEXT;
BEGIN
  v_emp_id := COALESCE(NULLIF(NEW.raw_user_meta_data->>'employee_id', ''), 'EMP-' || upper(substr(NEW.id::text, 1, 6)));
  
  -- If employee_id is taken by another profile, append random suffix
  IF EXISTS (SELECT 1 FROM public.profiles WHERE employee_id = v_emp_id AND id != NEW.id) THEN
    v_emp_id := v_emp_id || '-' || floor(random()*1000)::text;
  END IF;

  INSERT INTO public.profiles (id, email, full_name, employee_id, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NULLIF(NEW.raw_user_meta_data->>'full_name', ''), split_part(NEW.email, '@', 1)),
    v_emp_id,
    COALESCE(NULLIF(NEW.raw_user_meta_data->>'role', ''), 'employee')
  )
  ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    role = EXCLUDED.role,
    updated_at = now();

  INSERT INTO public.leave_balances (employee_id, leave_type, total_days)
  VALUES
    (NEW.id, 'paid',   24),
    (NEW.id, 'sick',   10),
    (NEW.id, 'unpaid',  0)
  ON CONFLICT (employee_id, leave_type, year) DO NOTHING;

  INSERT INTO public.salary (employee_id)
  VALUES (NEW.id)
  ON CONFLICT (employee_id) DO NOTHING;

  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- =============================================
-- ROW LEVEL SECURITY
-- =============================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leave_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leave_balances ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.salary ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.holidays ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;

-- PROFILES policies
DROP POLICY IF EXISTS "profiles_select" ON public.profiles;
CREATE POLICY "profiles_select" ON public.profiles
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "profiles_insert_own" ON public.profiles;
CREATE POLICY "profiles_insert_own" ON public.profiles
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE TO authenticated
  USING (auth.uid() = id OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role = 'admin'));

DROP POLICY IF EXISTS "profiles_delete_admin" ON public.profiles;
CREATE POLICY "profiles_delete_admin" ON public.profiles
  FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role = 'admin'));

-- ATTENDANCE policies
DROP POLICY IF EXISTS "attendance_select" ON public.attendance;
CREATE POLICY "attendance_select" ON public.attendance
  FOR SELECT TO authenticated
  USING (employee_id = auth.uid() OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role = 'admin'));

DROP POLICY IF EXISTS "attendance_insert" ON public.attendance;
CREATE POLICY "attendance_insert" ON public.attendance
  FOR INSERT TO authenticated
  WITH CHECK (employee_id = auth.uid());

DROP POLICY IF EXISTS "attendance_update" ON public.attendance;
CREATE POLICY "attendance_update" ON public.attendance
  FOR UPDATE TO authenticated
  USING (employee_id = auth.uid() OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role = 'admin'));

-- LEAVE REQUESTS policies
DROP POLICY IF EXISTS "leave_requests_select" ON public.leave_requests;
CREATE POLICY "leave_requests_select" ON public.leave_requests
  FOR SELECT TO authenticated
  USING (employee_id = auth.uid() OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role = 'admin'));

DROP POLICY IF EXISTS "leave_requests_insert" ON public.leave_requests;
CREATE POLICY "leave_requests_insert" ON public.leave_requests
  FOR INSERT TO authenticated
  WITH CHECK (employee_id = auth.uid());

DROP POLICY IF EXISTS "leave_requests_update" ON public.leave_requests;
CREATE POLICY "leave_requests_update" ON public.leave_requests
  FOR UPDATE TO authenticated
  USING (employee_id = auth.uid() OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role = 'admin'));

-- LEAVE BALANCES policies
DROP POLICY IF EXISTS "leave_balances_select" ON public.leave_balances;
CREATE POLICY "leave_balances_select" ON public.leave_balances
  FOR SELECT TO authenticated
  USING (employee_id = auth.uid() OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role = 'admin'));

DROP POLICY IF EXISTS "leave_balances_update_admin" ON public.leave_balances;
CREATE POLICY "leave_balances_update_admin" ON public.leave_balances
  FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role = 'admin'));

-- SALARY policies
DROP POLICY IF EXISTS "salary_select" ON public.salary;
CREATE POLICY "salary_select" ON public.salary
  FOR SELECT TO authenticated
  USING (employee_id = auth.uid() OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role = 'admin'));

DROP POLICY IF EXISTS "salary_manage_admin" ON public.salary;
CREATE POLICY "salary_manage_admin" ON public.salary
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role = 'admin'));

-- HOLIDAYS policies
DROP POLICY IF EXISTS "holidays_select" ON public.holidays;
CREATE POLICY "holidays_select" ON public.holidays
  FOR SELECT TO authenticated USING (true);

-- DOCUMENTS policies
DROP POLICY IF EXISTS "documents_select" ON public.documents;
CREATE POLICY "documents_select" ON public.documents
  FOR SELECT TO authenticated
  USING (employee_id = auth.uid() OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role = 'admin'));

DROP POLICY IF EXISTS "documents_insert" ON public.documents;
CREATE POLICY "documents_insert" ON public.documents
  FOR INSERT TO authenticated
  WITH CHECK (employee_id = auth.uid());

-- =============================================
-- SEED: Holidays for 2025
-- =============================================
INSERT INTO public.holidays (name, date, year) VALUES
  ('New Year''s Day',        '2025-01-01', 2025),
  ('Republic Day',           '2025-01-26', 2025),
  ('Holi',                   '2025-03-14', 2025),
  ('Good Friday',            '2025-04-18', 2025),
  ('Independence Day',       '2025-08-15', 2025),
  ('Gandhi Jayanti',         '2025-10-02', 2025),
  ('Dussehra',               '2025-10-02', 2025),
  ('Diwali',                 '2025-10-20', 2025),
  ('Christmas',              '2025-12-25', 2025)
-- =============================================
-- HELPER FUNCTIONS & RPC
-- =============================================
CREATE OR REPLACE FUNCTION public.check_employee_id_exists(emp_id TEXT)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles WHERE lower(employee_id) = lower(trim(emp_id))
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION public.check_employee_id_exists(TEXT) TO anon, authenticated;

