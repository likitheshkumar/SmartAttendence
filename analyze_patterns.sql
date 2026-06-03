-- ANALYZE YOUR ACTUAL PATTERNS: Run this in Supabase SQL Editor
-- This will show us exactly what patterns you have and fix the logic

-- 1. Show all roll numbers with their actual patterns
SELECT 
  roll_number,
  name,
  department,
  LENGTH(roll_number) as length,
  SUBSTRING(roll_number, 1, 2) as chars_1_2,
  SUBSTRING(roll_number, 3, 4) as chars_3_6,
  SUBSTRING(roll_number, 7, 2) as chars_7_8,
  SUBSTRING(roll_number, -1) as last_char,
  REGEXP_MATCHES(roll_number, '\d') as digits,
  REGEXP_MATCHES(roll_number, '[A-Z]') as letters
FROM students
ORDER BY roll_number
LIMIT 20;

-- 2. Group by actual patterns found in your data
SELECT 
  LENGTH(roll_number) as roll_length,
  COUNT(*) as count,
  STRING_AGG(roll_number, ', ') as examples
FROM students
GROUP BY LENGTH(roll_number)
ORDER BY roll_length;

-- 3. Try to extract year and see what we get
SELECT 
  roll_number,
  CASE 
    WHEN roll_number ~ '\d{4}' THEN CAST(SUBSTRING(roll_number, '\d{4}') AS INTEGER)
    ELSE NULL
  END as extracted_year,
  CASE 
    WHEN roll_number ~ '[A-Z]' THEN SUBSTRING(roll_number, '[A-Z]', 'g')[1]
    ELSE NULL
  END as first_letter,
  CASE 
    WHEN roll_number ~ '[A-Z]' THEN SUBSTRING(roll_number, '[A-Z]', 'g')[array_length(REGEXP_MATCHES(roll_number, '[A-Z]'), 1)]
    ELSE NULL
  END as last_letter
FROM students
ORDER BY roll_number
LIMIT 15;

-- 4. Test our year calculation logic
SELECT 
  roll_number,
  CASE 
    WHEN roll_number ~ '\d{4}' THEN 
      EXTRACT(YEAR FROM CURRENT_DATE) - CAST(SUBSTRING(roll_number, '\d{4}') AS INTEGER) + 1
    ELSE 1
  END as calculated_year,
  CASE 
    WHEN roll_number ~ '[A-Z]$' THEN SUBSTRING(roll_number, '[A-Z]$')
    WHEN roll_number ~ '[A-Z]' THEN SUBSTRING(roll_number, '[A-Z]', 'g')[array_length(REGEXP_MATCHES(roll_number, '[A-Z]'), 1)]
    ELSE 'A'
  END as calculated_section
FROM students
ORDER BY roll_number
LIMIT 15;
