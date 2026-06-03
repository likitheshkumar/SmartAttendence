-- CHECK REAL DATA: Run this in Supabase SQL Editor
-- This will show us exactly what data we have and how to extract year/section

-- 1. Show actual roll numbers and patterns
SELECT 
  roll_number,
  name,
  department,
  LENGTH(roll_number) as roll_length,
  SUBSTRING(roll_number, 1, 2) as first_two,
  SUBSTRING(roll_number, 3, 4) as middle_four,
  SUBSTRING(roll_number, -1) as last_char,
  CASE 
    WHEN roll_number ~ '^[A-Z]{2}\d{4}[A-Z]$' THEN 'DEPT_YEAR_SECTION'
    WHEN roll_number ~ '^\d{4}[A-Z]{2}\d+$' THEN 'YEAR_DEPT_ROLL'
    WHEN roll_number ~ '^[A-Z]{2}\d{6}$' THEN 'DEPT_YEARROLL'
    WHEN roll_number ~ '^\d{2}[A-Z]{2}\d+$' THEN '2YEAR_DEPT_ROLL'
    ELSE 'UNKNOWN_PATTERN'
  END as pattern_type
FROM students
ORDER BY roll_number
LIMIT 20;

-- 2. Show unique patterns in your data
SELECT 
  CASE 
    WHEN roll_number ~ '^[A-Z]{2}\d{4}[A-Z]$' THEN 'DEPT_YEAR_SECTION (e.g., CS2021A)'
    WHEN roll_number ~ '^\d{4}[A-Z]{2}\d+$' THEN 'YEAR_DEPT_ROLL (e.g., 2021CS01)'
    WHEN roll_number ~ '^[A-Z]{2}\d{6}$' THEN 'DEPT_YEARROLL (e.g., CS202101)'
    WHEN roll_number ~ '^\d{2}[A-Z]{2}\d+$' THEN '2YEAR_DEPT_ROLL (e.g., 21CS01)'
    ELSE 'UNKNOWN_PATTERN'
  END as pattern_type,
  COUNT(*) as count,
  STRING_AGG(roll_number, ', ') as examples
FROM students
GROUP BY pattern_type
ORDER BY count DESC;

-- 3. Extract year based on actual patterns
SELECT 
  roll_number,
  CASE 
    WHEN roll_number ~ '^[A-Z]{2}\d{4}[A-Z]$' THEN 
      EXTRACT(YEAR FROM CURRENT_DATE) - CAST(SUBSTRING(roll_number, 4, 4) AS INTEGER) + 1
    WHEN roll_number ~ '^\d{4}[A-Z]{2}\d+$' THEN 
      EXTRACT(YEAR FROM CURRENT_DATE) - CAST(SUBSTRING(roll_number, 1, 4) AS INTEGER) + 1
    WHEN roll_number ~ '^[A-Z]{2}\d{6}$' THEN 
      EXTRACT(YEAR FROM CURRENT_DATE) - CAST(SUBSTRING(roll_number, 3, 4) AS INTEGER) + 1
    WHEN roll_number ~ '^\d{2}[A-Z]{2}\d+$' THEN 
      EXTRACT(YEAR FROM CURRENT_DATE) - (2000 + CAST(SUBSTRING(roll_number, 1, 2) AS INTEGER)) + 1
    ELSE 1
  END as calculated_year,
  CASE 
    WHEN roll_number ~ '^[A-Z]{2}\d{4}[A-Z]$' THEN SUBSTRING(roll_number, -1)
    WHEN roll_number ~ '^\d{4}[A-Z]{2}\d+$' THEN SUBSTRING(roll_number, 7, 1)
    WHEN roll_number ~ '^[A-Z]{2}\d{6}$' THEN SUBSTRING(roll_number, -1)
    WHEN roll_number ~ '^\d{2}[A-Z]{2}\d+$' THEN SUBSTRING(roll_number, 4, 1)
    ELSE 'A'
  END as calculated_section
FROM students
ORDER BY roll_number
LIMIT 15;
