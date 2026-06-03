-- FINAL COMPREHENSIVE REGISTRATION FIX
-- Run this in your Supabase SQL Editor to fix both registration and login issues.

-- 1. Ensure unique constraints on user_id so ON CONFLICT works in the trigger
DO $$ 
BEGIN 
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'students_user_id_key') THEN
        ALTER TABLE public.students ADD CONSTRAINT students_user_id_key UNIQUE (user_id);
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'faculty_user_id_key') THEN
        ALTER TABLE public.faculty ADD CONSTRAINT faculty_user_id_key UNIQUE (user_id);
    END IF;
END $$;

-- 2. Create a secure function to look up email by roll number (Fixes "Student not found" during login)
CREATE OR REPLACE FUNCTION public.get_student_email_by_roll(roll_no TEXT)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN (SELECT email FROM public.students WHERE UPPER(roll_number) = UPPER(roll_no) LIMIT 1);
END;
$$;

-- Allow unauthenticated users to use this function
GRANT EXECUTE ON FUNCTION public.get_student_email_by_roll TO anon, authenticated;

-- 3. Refined Trigger Function to handle profile creation automatically
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
    user_role app_role;
    raw_name TEXT;
    raw_roll TEXT;
    raw_dept_id UUID;
    dept_str TEXT;
BEGIN
    -- Extract values from metadata
    user_role := COALESCE((new.raw_user_meta_data->>'role')::app_role, 'student');
    raw_name := new.raw_user_meta_data->>'name';
    raw_roll := new.raw_user_meta_data->>'rollNumber';
    dept_str := new.raw_user_meta_data->>'departmentId';
    
    -- Try to cast departmentId safely
    IF dept_str IS NOT NULL AND dept_str <> '' THEN
        BEGIN
            raw_dept_id := dept_str::uuid;
        EXCEPTION WHEN OTHERS THEN
            raw_dept_id := NULL;
        END;
    ELSE
        raw_dept_id := NULL;
    END IF;

    -- A. Create Profile in public.profiles
    INSERT INTO public.profiles (id, email, role)
    VALUES (new.id, new.email, user_role)
    ON CONFLICT (id) DO UPDATE SET 
        role = EXCLUDED.role,
        email = EXCLUDED.email;

    -- B. Create entry in user_roles
    INSERT INTO public.user_roles (user_id, role)
    VALUES (new.id, user_role)
    ON CONFLICT (user_id, role) DO NOTHING;

    -- C. Create Student or Faculty record 
    IF user_role = 'student' THEN
        INSERT INTO public.students (user_id, roll_number, name, email, department_id)
        VALUES (
            new.id, 
            UPPER(COALESCE(raw_roll, 'UNKNOWN')), 
            COALESCE(raw_name, 'Unknown Student'), 
            new.email,
            raw_dept_id
        )
        ON CONFLICT (user_id) DO UPDATE SET
            roll_number = EXCLUDED.roll_number,
            name = EXCLUDED.name,
            email = EXCLUDED.email,
            department_id = EXCLUDED.department_id;
            
    ELSIF user_role = 'faculty' THEN
        INSERT INTO public.faculty (user_id, name, email)
        VALUES (
            new.id, 
            COALESCE(raw_name, 'Unknown Faculty'), 
            new.email
        )
        ON CONFLICT (user_id) DO UPDATE SET
            name = EXCLUDED.name,
            email = EXCLUDED.email;
    END IF;

    RETURN new;
END;
$$;

-- Ensure the trigger is active
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- Ensure schema permissions
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO postgres, service_role;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO anon, authenticated;
