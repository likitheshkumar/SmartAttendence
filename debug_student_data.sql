-- DEBUG: Check current student data structure
-- Run this in Supabase SQL Editor to see what data we actually have

-- 1. Check if year and section columns exist
SELECT column_name, data_type, column_default 
FROM information_schema.columns 
WHERE table_name = 'students' 
ORDER BY column_name;

-- 2. Show sample student data with roll numbers
SELECT 
  id, 
  roll_number, 
  name, 
  department,
  department_id,
  semester,
  -- Try to select year and section (will show error if they don't exist)
  CASE 
    WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'students' AND column_name = 'year') 
    THEN (SELECT year::text FROM students s2 WHERE s2.id = s.id LIMIT 1)
    ELSE 'COLUMN_NOT_EXISTS'
  END as year_status,
  CASE 
    WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'students' AND column_name = 'section') 
    THEN (SELECT section FROM students s2 WHERE s2.id = s.id LIMIT 1)
    ELSE 'COLUMN_NOT_EXISTS'
  END as section_status
FROM students s
ORDER BY roll_number
LIMIT 10;

-- 3. Show unique roll number patterns to understand year/section encoding
SELECT 
  roll_number,
  CASE 
    WHEN roll_number ~ '^[A-Z]{2}\d{4}[A-Z]$' THEN 'PATTERN: DeptCode+Year+Section'
    WHEN roll_number ~ '^\d{4}[A-Z]$' THEN 'PATTERN: Year+Section'
    WHEN roll_number ~ '^[A-Z]{2}\d{4}$' THEN 'PATTERN: DeptCode+Year'
    ELSE 'OTHER_PATTERN'
  END as roll_pattern
FROM students
ORDER BY roll_number
LIMIT 10;

-- 4. Count students by potential year (extracted from roll number)
SELECT 
  CASE 
    WHEN roll_number ~ '\d{4}' THEN 
      EXTRACT(YEAR FROM CURRENT_DATE) - (2000 + CAST(SUBSTRING(roll_number, '\d{4}') AS INTEGER)) + 1
    ELSE 1
  END as inferred_year,
  COUNT(*) as student_count
FROM students
GROUP BY inferred_year
ORDER BY inferred_year;

-- 5. Count students by potential section (extracted from roll number)
SELECT 
  CASE 
    WHEN roll_number ~ '[A-Z]$' THEN SUBSTRING(roll_number, '[A-Z]$')
    ELSE 'A'
  END as inferred_section,
  COUNT(*) as student_count
FROM students
GROUP BY inferred_section
ORDER BY inferred_section;
