-- Run this migration in Supabase SQL Editor
-- Go to Supabase Dashboard → SQL Editor → New Query
-- Copy and paste this entire script and run it

-- Add year, section, and status columns to students table
ALTER TABLE students 
ADD COLUMN IF NOT EXISTS year INTEGER DEFAULT 1,
ADD COLUMN IF NOT EXISTS section TEXT DEFAULT 'A',
ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'Active';

-- Add index for better performance on year filtering
CREATE INDEX IF NOT EXISTS idx_students_year ON students(year);

-- Add index for better performance on department filtering
CREATE INDEX IF NOT EXISTS idx_students_department ON students(department);

-- Add index for better performance on section filtering
CREATE INDEX IF NOT EXISTS idx_students_section ON students(section);

-- Add composite index for hierarchical queries
CREATE INDEX IF NOT EXISTS idx_students_hierarchy ON students(year, department, section);

-- Verify the columns were added
SELECT column_name, data_type, column_default 
FROM information_schema.columns 
WHERE table_name = 'students' 
AND column_name IN ('year', 'section', 'status')
ORDER BY column_name;
