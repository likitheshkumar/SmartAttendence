-- ADD SUB-DEPARTMENTS FOR COMPUTER SCIENCE
-- Data Science, AI, AI & ML

-- Insert Data Science
INSERT INTO public.departments (name, code) 
VALUES ('Computer Science (Data Science)', 'CSD')
ON CONFLICT DO NOTHING;

-- Insert AI
INSERT INTO public.departments (name, code) 
VALUES ('Computer Science (AI)', 'CSA')
ON CONFLICT DO NOTHING;

-- Insert AI & ML
INSERT INTO public.departments (name, code) 
VALUES ('Computer Science (AI & ML)', 'CSM')
ON CONFLICT DO NOTHING;
