-- GENERATE SAMPLE ATTENDANCE DATA
-- This script creates realistic attendance records for existing users
-- Run this in Supabase SQL Editor

-- First, let's see what students we have
SELECT COUNT(*) as total_students FROM students;

-- Get sample of existing students
SELECT id, roll_number, name, department FROM students LIMIT 10;

-- Generate attendance records for the past 3 months
-- This will create records with realistic attendance patterns (60-90%)

DO $$
DECLARE
    student_record RECORD;
    subject_list TEXT[] := ARRAY['Mathematics', 'Physics', 'Chemistry', 'Computer Science', 'English', 'Electronics', 'Data Structures', 'Algorithms', 'Database Systems', 'Web Development'];
    current_date DATE;
    attendance_status TEXT;
    base_percentage INTEGER;
    random_offset INTEGER;
    final_percentage INTEGER;
    total_classes INTEGER;
    attended_classes INTEGER;
    faculty_id TEXT := 'demo-faculty-001'; -- You may need to update this
BEGIN
    -- Generate attendance for each student
    FOR student_record IN SELECT id, roll_number FROM students LOOP
        -- Generate a base attendance percentage for each student (60-90%)
        base_percentage := 60 + FLOOR(RANDOM() * 31); -- 60-90%
        
        -- For each subject
        FOREACH subject IN ARRAY subject_list LOOP
            -- For the past 90 days
            FOR i IN 0..89 LOOP
                current_date := CURRENT_DATE - i;
                
                -- Skip weekends
                IF EXTRACT(DOW FROM current_date) IN (0, 6) THEN
                    CONTINUE;
                END IF;
                
                -- Determine attendance status based on student's base percentage
                random_offset := FLOOR(RANDOM() * 21) - 10; -- -10 to +10
                final_percentage := base_percentage + random_offset;
                final_percentage := GREATEST(60, LEAST(95, final_percentage)); -- Clamp between 60-95%
                
                -- Determine if present on this day
                IF FLOOR(RANDOM() * 100) < final_percentage THEN
                    attendance_status := 'present';
                ELSE
                    attendance_status := 'absent';
                END IF;
                
                -- Insert attendance record
                INSERT INTO attendance (
                    student_id,
                    subject,
                    date,
                    status,
                    marked_by,
                    created_at
                ) VALUES (
                    student_record.id,
                    subject,
                    current_date,
                    attendance_status,
                    faculty_id,
                    NOW()
                )
                ON CONFLICT (student_id, subject, date) DO NOTHING;
            END LOOP;
        END LOOP;
        
        -- Log progress
        RAISE NOTICE 'Generated attendance for student: % (base: %%)', student_record.roll_number, base_percentage;
    END LOOP;
    
    RAISE NOTICE 'Sample attendance data generation completed!';
END $$;

-- Show results
SELECT 
    s.roll_number,
    s.name,
    COUNT(a.id) as total_classes,
    COUNT(CASE WHEN a.status = 'present' THEN 1 END) as present_classes,
    ROUND((COUNT(CASE WHEN a.status = 'present' THEN 1 END) * 100.0 / COUNT(a.id)), 2) as attendance_percentage
FROM students s
LEFT JOIN attendance a ON s.id = a.student_id
WHERE a.date >= CURRENT_DATE - INTERVAL '30 days'
GROUP BY s.id, s.roll_number, s.name
ORDER BY attendance_percentage DESC
LIMIT 20;
