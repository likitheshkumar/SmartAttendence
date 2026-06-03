-- SIMPLE RANDOM ATTENDANCE GENERATOR
-- Generates random attendance (60-95%) for each student and each subject
-- No categories, no zeros, just random realistic data
-- Run this in Supabase SQL Editor

-- Check existing data
SELECT COUNT(*) as total_students FROM students;
SELECT COUNT(*) as existing_attendance FROM attendance;

-- Generate random attendance for each student and subject
DO $$
DECLARE
    student_record RECORD;
    subject_list TEXT[] := ARRAY['Mathematics', 'Physics', 'Chemistry', 'Computer Science', 'English', 'Electronics', 'Data Structures', 'Algorithms', 'Database Systems', 'Web Development'];
    attendance_date DATE;
    attendance_status TEXT;
    attendance_percentage INTEGER;
    faculty_id TEXT;
    days_back INTEGER := 60; -- Past 2 months
    day_counter INTEGER;
    subject_index INTEGER;
    current_subject TEXT;
BEGIN
    -- Get first faculty ID for marking attendance
    SELECT id INTO faculty_id FROM faculty LIMIT 1;
    
    IF faculty_id IS NULL THEN
        faculty_id := 'demo-faculty-001';
    END IF;
    
    -- Generate attendance for each student
    FOR student_record IN SELECT id, roll_number FROM students LOOP
        -- Random attendance percentage for this student (60-95%)
        attendance_percentage := 60 + FLOOR(RANDOM() * 36); -- 60-95%
        
        -- For each subject using traditional loop
        FOR subject_index IN 1..array_length(subject_list, 1) LOOP
            current_subject := subject_list[subject_index];
            
            -- For each day in the past
            FOR day_counter IN 0..days_back LOOP
                attendance_date := CURRENT_DATE - day_counter;
                
                -- Skip weekends
                IF EXTRACT(DOW FROM attendance_date) IN (0, 6) THEN
                    CONTINUE;
                END IF;
                
                -- Determine if present based on random percentage
                IF FLOOR(RANDOM() * 100) < attendance_percentage THEN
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
                    current_subject,
                    attendance_date,
                    attendance_status,
                    faculty_id,
                    NOW()
                )
                ON CONFLICT (student_id, subject, date) DO NOTHING;
            END LOOP;
        END LOOP;
        
        RAISE NOTICE 'Generated attendance for %: %%%', student_record.roll_number, attendance_percentage;
    END LOOP;
    
    RAISE NOTICE 'Random attendance generation completed!';
END $$;

-- Show results
SELECT 
    s.roll_number,
    s.name,
    COUNT(a.id) as total_classes,
    COUNT(CASE WHEN a.status = 'present' THEN 1 END) as present_classes,
    ROUND((COUNT(CASE WHEN a.status = 'present' THEN 1 END) * 100.0 / COUNT(a.id)), 2) as attendance_percentage
FROM students s
JOIN attendance a ON s.id = a.student_id
WHERE a.date >= CURRENT_DATE - INTERVAL '30 days'
GROUP BY s.id, s.roll_number, s.name
ORDER BY attendance_percentage DESC;
