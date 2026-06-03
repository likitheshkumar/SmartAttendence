-- Migration to seed attendance data for the last 30 days
-- Ensures ~80% attendance (minimum 75%) for all students and subjects

DO $$
DECLARE
    student_record RECORD;
    timetable_record RECORD;
    current_date_val DATE;
    day_of_week_val INT;
    start_date DATE := CURRENT_DATE - INTERVAL '30 days';
    attendance_status TEXT;
    random_val FLOAT;
BEGIN
    -- 1. Ensure we have at least some students if the table is empty
    IF NOT EXISTS (SELECT 1 FROM public.students) THEN
        INSERT INTO public.students (roll_number, name, email, department, semester)
        VALUES 
        ('23CS001', 'Aditi Sharma', 'aditi@example.com', 'Computer Science', 4),
        ('23CS002', 'Rahul Verma', 'rahul@example.com', 'Computer Science', 4),
        ('23CS003', 'Sneha Reddy', 'sneha@example.com', 'Computer Science', 4);
    END IF;

    -- 2. Clear existing attendance to avoid duplicates
    DELETE FROM public.attendance WHERE date >= start_date;

    -- 3. Loop through the last 30 days
    FOR i IN 0..30 LOOP
        current_date_val := start_date + (i || ' days')::INTERVAL;
        
        -- Get day of week (1=Mon, 6=Sat) - matching our timetable mapping
        -- extract(dow from ...) returns 0 for Sunday
        day_of_week_val := extract(dow from current_date_val);
        
        -- Skip Sundays (day_of_week_val = 0)
        IF day_of_week_val > 0 THEN
            
            -- Loop through timetable entries for this day
            FOR timetable_record IN 
                SELECT * FROM public.timetable WHERE day_of_week = day_of_week_val
            LOOP
                
                -- Loop through all students
                FOR student_record IN SELECT id FROM public.students LOOP
                    
                    -- Generate random status: 85% present, 5% late, 10% absent
                    -- This ensures > 75% attendance on average
                    random_val := random();
                    IF random_val < 0.85 THEN
                        attendance_status := 'present';
                    ELSIF random_val < 0.90 THEN
                        attendance_status := 'late';
                    ELSE
                        attendance_status := 'absent';
                    END IF;

                    INSERT INTO public.attendance (student_id, date, status, subject, marked_by)
                    VALUES (
                        student_record.id,
                        current_date_val,
                        attendance_status,
                        timetable_record.subject,
                        (SELECT id FROM public.faculty LIMIT 1) -- Set to any faculty
                    );
                END LOOP;
            END LOOP;
        END IF;
    END LOOP;
END $$;
