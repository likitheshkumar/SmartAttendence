-- Truncate all tables to start fresh
-- We do this in order of dependencies (child tables first)
TRUNCATE TABLE public.attendance CASCADE;
TRUNCATE TABLE public.student_tasks CASCADE;
TRUNCATE TABLE public.tasks CASCADE;
TRUNCATE TABLE public.enrollments CASCADE;
TRUNCATE TABLE public.skill_courses CASCADE;
TRUNCATE TABLE public.exam_results CASCADE;
TRUNCATE TABLE public.face_data CASCADE;
TRUNCATE TABLE public.students CASCADE;
TRUNCATE TABLE public.faculty CASCADE;
TRUNCATE TABLE public.user_roles CASCADE;
TRUNCATE TABLE public.profiles CASCADE;

-- Note: This does NOT delete users from auth.users. 
-- The user will need to manually delete them from the Supabase Dashboard,
-- or they will get "User already registered" errors from Supabase Auth itself.
