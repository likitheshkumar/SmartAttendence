-- GENERATE REALISTIC ATTENDANCE DATA WITH STUDENT PROFILES
-- This creates different attendance patterns for different types of students
-- Run this in Supabase SQL Editor

-- First, let's see what students and faculty we have
SELECT COUNT(*) as total_students FROM students;
SELECT COUNT(*) as total_faculty FROM faculty;

-- Create realistic attendance patterns
DO $$
DECLARE
    student_record RECORD;
    faculty_record RECORD;
    subject_list TEXT[] := ARRAY['Mathematics', 'Physics', 'Chemistry', 'Computer Science', 'English', 'Electronics', 'Data Structures', 'Algorithms', 'Database Systems', 'Web Development'];
    current_date DATE;
    attendance_status TEXT;
    student_type TEXT;
    base_percentage INTEGER;
    random_offset INTEGER;
    final_percentage INTEGER;
    days_to_generate INTEGER := 90; -- Past 3 months
    faculty_id TEXT;
BEGIN
    -- Get first faculty ID for marking attendance
    SELECT id INTO faculty_id FROM faculty LIMIT 1;
    
    IF faculty_id IS NULL THEN
        RAISE NOTICE 'No faculty found, using demo ID';
        faculty_id := 'demo-faculty-001';
    END IF;
    
    -- Generate attendance for each student
    FOR student_record IN SELECT id, roll_number, name FROM students LOOP
        -- Assign student type based on roll number (consistent pattern)
        -- This ensures same student always has similar attendance pattern
        student_type := CASE 
            WHEN SUBSTRING(student_record.roll_number, 1, 1) = 'A' THEN 'excellent' -- 85-95%
            WHEN SUBSTRING(student_record.roll_number, 1, 1) = 'B' THEN 'good'       -- 75-85%
            WHEN SUBSTRING(student_record.roll_number, 1, 1) = 'C' THEN 'average'    -- 65-75%
            WHEN SUBSTRING(student_record.roll_number, 1, 1) = 'D' THEN 'below_avg' -- 60-70%
            ELSE 'average' -- 65-75%
        END;
        
        -- Set base percentage based on student type
        base_percentage := CASE student_type
            WHEN 'excellent' THEN 85 + FLOOR(RANDOM() * 11)  -- 85-95%
            WHEN 'good'       THEN 75 + FLOOR(RANDOM() * 11)  -- 75-85%
            WHEN 'average'    THEN 65 + FLOOR(RANDOM() * 11)  -- 65-75%
            WHEN 'below_avg'  THEN 60 + FLOOR(RANDOM() * 11)  -- 60-70%
            ELSE 70
        END;
        
        -- For each subject
        FOREACH subject IN ARRAY subject_list LOOP
            -- For each day in the past
            FOR i IN 0..days_to_generate LOOP
                current_date := CURRENT_DATE - i;
                
                -- Skip weekends
                IF EXTRACT(DOW FROM current_date) IN (0, 6) THEN
                    CONTINUE;
                END IF;
                
                -- Add some randomness but keep within student type range
                random_offset := FLOOR(RANDOM() * 11) - 5; -- -5 to +5
                
                -- Different students have different patterns for different subjects
                IF student_type = 'excellent' THEN
                    -- Excellent students are consistent across subjects
                    final_percentage := base_percentage + random_offset;
                ELSIF student_type = 'good' THEN
                    -- Good students might be slightly better in core subjects
                    IF subject IN ('Mathematics', 'Computer Science', 'Data Structures') THEN
                        final_percentage := base_percentage + 3 + random_offset;
                    ELSE
                        final_percentage := base_percentage + random_offset;
                    END IF;
                ELSIF student_type = 'average' THEN
                    -- Average students vary more
                    final_percentage := base_percentage + random_offset;
                ELSE
                    -- Below average students struggle more
                    IF subject IN ('Mathematics', 'Algorithms') THEN
                        final_percentage := base_percentage - 5 + random_offset;
                    ELSE
                        final_percentage := base_percentage + random_offset;
                    END IF;
                END IF;
                
                -- Clamp between 55-95%
                final_percentage := GREATEST(55, LEAST(95, final_percentage));
                
                -- Determine attendance status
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
        RAISE NOTICE 'Generated attendance for % (%s - base: %%)', 
            student_record.roll_number, student_type, base_percentage;
    END LOOP;
    
    RAISE NOTICE 'Realistic attendance data generation completed!';
END $$;

-- Show attendance statistics by student type (based on roll number pattern)
WITH student_stats AS (
    SELECT 
        s.roll_number,
        s.name,
        CASE 
            WHEN SUBSTRING(s.roll_number, 1, 1) = 'A' THEN 'Excellent (85-95%)'
            WHEN SUBSTRING(s.roll_number, 1, 1) = 'B' THEN 'Good (75-85%)'
            WHEN SUBSTRING(s.roll_number, 1, 1) = 'C' THEN 'Average (65-75%)'
            WHEN SUBSTRING(s.roll_number, 1, 1) = 'D' THEN 'Below Average (60-70%)'
            ELSE 'Average (65-75%)'
        END as student_category,
        COUNT(a.id) as total_classes,
        COUNT(CASE WHEN a.status = 'present' THEN 1 END) as present_classes,
        ROUND((COUNT(CASE WHEN a.status = 'present' THEN 1 END) * 100.0 / NULLIF(COUNT(a.id), 0)), 2) as attendance_percentage
    FROM students s
    LEFT JOIN attendance a ON s.id = a.student_id
    WHERE a.date >= CURRENT_DATE - INTERVAL '30 days'
    GROUP BY s.id, s.roll_number, s.name
)
SELECT 
    student_category,
    COUNT(*) as number_of_students,
    ROUND(AVG(attendance_percentage), 2) as avg_percentage,
    MIN(attendance_percentage) as min_percentage,
    MAX(attendance_percentage) as max_percentage
FROM student_stats
GROUP BY student_category
ORDER BY avg_percentage DESC;

-- Show top 10 students by attendance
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
ORDER BY attendance_percentage DESC
LIMIT 10;

-- Show bottom 10 students by attendance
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
ORDER BY attendance_percentage ASC
LIMIT 10;
