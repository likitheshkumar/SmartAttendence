-- QUICK FIX: Run this FIRST in Supabase SQL Editor
-- This will add the missing columns that are causing the errors

-- Step 1: Add the missing columns
ALTER TABLE students 
ADD COLUMN IF NOT EXISTS year INTEGER DEFAULT 1,
ADD COLUMN IF NOT EXISTS section TEXT DEFAULT 'A',
ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'Active';

-- Step 2: Verify the columns were added
SELECT column_name, data_type, column_default 
FROM information_schema.columns 
WHERE table_name = 'students' 
AND column_name IN ('year', 'section', 'status')
ORDER BY column_name;

-- Step 3: Test with a sample query (should work now)
SELECT id, roll_number, name, year, section, status 
FROM students 
LIMIT 5;
