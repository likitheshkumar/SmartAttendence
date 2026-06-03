-- CORRECTED PERMISSION FIX SCRIPT + ENROLLMENT POLICY
-- Run this to fix "permission denied" and enrollment RLS errors.

-- 1. Grant access to the public schema
GRANT USAGE ON SCHEMA public TO anon, authenticated;

-- 2. Grant access to authenticated users
GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL FUNCTIONS IN SCHEMA public TO authenticated;

-- 3. Grant access to anonymous (unlogged in) users
GRANT SELECT ON ALL TABLES IN SCHEMA public TO anon;
GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO anon;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO anon;

-- 4. Set "Default Privileges" for future tables
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO postgres;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO service_role;

ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON FUNCTIONS TO authenticated;

-- 5. Fix Timetable & Enrollment Policies
-- Allow anyone to view timetable
ALTER TABLE IF EXISTS public.timetable ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone can view timetable" ON public.timetable;
CREATE POLICY "Anyone can view timetable" ON public.timetable FOR SELECT USING (true);

-- Allow students to enroll themselves
ALTER TABLE IF EXISTS public.enrollments ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Students can enroll themselves" ON public.enrollments;
CREATE POLICY "Students can enroll themselves" ON public.enrollments 
  FOR INSERT WITH CHECK (student_id IN (SELECT id FROM public.students WHERE user_id = auth.uid()));

-- Ensure students can view their own enrollments
DROP POLICY IF EXISTS "Students can view own enrollments" ON public.enrollments;
CREATE POLICY "Students can view own enrollments" ON public.enrollments
  FOR SELECT USING (student_id IN (SELECT id FROM public.students WHERE user_id = auth.uid()));

-- Faculty/Admin management
DROP POLICY IF EXISTS "Faculty can manage enrollments" ON public.enrollments;
CREATE POLICY "Faculty can manage enrollments" ON public.enrollments
  FOR ALL USING (public.has_role(auth.uid(), 'faculty') OR public.has_role(auth.uid(), 'admin'));
