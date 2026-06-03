-- Clear existing timetable data
DELETE FROM public.timetable;

-- Insert Monday data
INSERT INTO public.timetable (day_of_week, start_time, end_time, subject, room) VALUES
(1, '09:00:00', '10:00:00', '23ENG601', 'NARESH'),
(1, '10:00:00', '11:00:00', '23ENG601', 'NARESH'),
(1, '11:00:00', '12:00:00', 'APTITUDE', 'DARSHAN'),
(1, '13:00:00', '14:00:00', '23CSD110', 'SHEIK JAMIL'),
(1, '14:00:00', '15:00:00', '23MD3M01', 'VIDHYASHREE'),
(1, '15:00:00', '16:00:00', '23CSD111', 'ROOPA'),
(1, '16:00:00', '17:00:00', '23CSD112', 'SWETHA');

-- Insert Tuesday data
INSERT INTO public.timetable (day_of_week, start_time, end_time, subject, room) VALUES
(2, '09:00:00', '10:00:00', '23CSD111', 'ROOPA'),
(2, '10:00:00', '11:00:00', '23CSD402', 'BREMANANTH'),
(2, '11:00:00', '12:00:00', '23CSD407', 'KIRAN KUMAR'),
(2, '13:00:00', '14:00:00', '23CSD112', 'SWETHA'),
(2, '14:00:00', '15:00:00', '23CSD207', 'SHEIK JAMIL'),
(2, '15:00:00', '16:00:00', '23CSD207', 'SHEIK JAMIL'),
(2, '16:00:00', '17:00:00', '23CSD207', 'SHEIK JAMIL');

-- Insert Wednesday data
INSERT INTO public.timetable (day_of_week, start_time, end_time, subject, room) VALUES
(3, '09:00:00', '10:00:00', '23CSD110', 'SHEIK JAMIL'),
(3, '10:00:00', '11:00:00', '23CSD111', 'ROOPA'),
(3, '11:00:00', '12:00:00', 'VERBAL', 'ANUSHA'),
(3, '13:00:00', '14:00:00', '23CSD402', 'BREMANANTH'),
(3, '14:00:00', '15:00:00', '23ENG601', 'NARESH'),
(3, '15:00:00', '16:00:00', '23MG3M01', 'KIRAN KUMAR'),
(3, '16:00:00', '17:00:00', '23MD3M01', 'VIDHYASHREE');

-- Insert Thursday data
INSERT INTO public.timetable (day_of_week, start_time, end_time, subject, room) VALUES
(4, '09:00:00', '10:00:00', '23CSD402', 'BREMANANTH'),
(4, '10:00:00', '11:00:00', '23MG3M01', 'KIRAN KUMAR'),
(4, '11:00:00', '12:00:00', 'SOFTSKILLS', 'ANANDAKUMAR'),
(4, '13:00:00', '14:00:00', '23ECE501', 'MAHAMMED'),
(4, '14:00:00', '15:00:00', '23ECE501', 'MAHAMMED'),
(4, '15:00:00', '16:00:00', 'TT2', 'KIRAN KUMAR'),
(4, '16:00:00', '17:00:00', 'TT2', 'KIRAN KUMAR');

-- Insert Friday data
INSERT INTO public.timetable (day_of_week, start_time, end_time, subject, room) VALUES
(5, '09:00:00', '10:00:00', '23CSD208', 'ROOPA'),
(5, '10:00:00', '11:00:00', '23CSD208', 'ROOPA'),
(5, '11:00:00', '12:00:00', '23CSD208', 'ROOPA'),
(5, '13:00:00', '14:00:00', 'APTITUDE', 'DARSHAN'),
(5, '14:00:00', '15:00:00', '23CSD407', 'KIRAN KUMAR'),
(5, '15:00:00', '16:00:00', 'TT1', 'DURGA CHARAN'),
(5, '16:00:00', '17:00:00', 'TT1', 'DURGA CHARAN');

-- Insert Saturday data
INSERT INTO public.timetable (day_of_week, start_time, end_time, subject, room) VALUES
(6, '09:00:00', '10:00:00', '23CSD407', 'KIRAN KUMAR'),
(6, '10:00:00', '11:00:00', '23CSD110', 'SHEIK JAMIL'),
(6, '11:00:00', '12:00:00', '23CSD112', 'SWETHA'),
(6, '13:00:00', '14:00:00', 'CTDS2', 'VIDHYASHREE'),
(6, '14:00:00', '15:00:00', 'CTDS2', 'VIDHYASHREE');
