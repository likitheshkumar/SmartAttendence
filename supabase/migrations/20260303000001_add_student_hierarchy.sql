-- Add hierarchical structure to students table
ALTER TABLE public.students 
ADD COLUMN IF NOT EXISTS year INTEGER NOT NULL DEFAULT 1,
ADD COLUMN IF NOT EXISTS section TEXT NOT NULL DEFAULT 'A',
ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Inactive'));

-- Create index for better performance
CREATE INDEX IF NOT EXISTS idx_students_year_department_section ON public.students(year, department, section);

-- Update existing students to have default values
UPDATE public.students 
SET year = 1, section = 'A', status = 'Active' 
WHERE year IS NULL OR section IS NULL OR status IS NULL;

-- Add hierarchical fields to attendance table for better tracking
ALTER TABLE public.attendance 
ADD COLUMN IF NOT EXISTS year INTEGER,
ADD COLUMN IF NOT EXISTS department TEXT,
ADD COLUMN IF NOT EXISTS section TEXT,
ADD COLUMN IF NOT EXISTS period TEXT;

-- Create unique constraint to prevent duplicate attendance
ALTER TABLE public.attendance 
ADD CONSTRAINT unique_attendance_record 
UNIQUE (student_id, date, subject, year, department, section, period);

-- Create index for attendance queries
CREATE INDEX IF NOT EXISTS idx_attendance_hierarchy ON public.attendance(year, department, section, date);
