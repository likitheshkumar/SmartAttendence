-- Create departments table
CREATE TABLE public.departments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  code TEXT NOT NULL UNIQUE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;

-- Anyone can view departments (for registration dropdown)
CREATE POLICY "Anyone can view departments"
ON public.departments FOR SELECT
USING (true);

-- Only admins can manage departments
CREATE POLICY "Admins can manage departments"
ON public.departments FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

-- Insert some default departments
INSERT INTO public.departments (name, code) VALUES
  ('Computer Science', 'CS'),
  ('Electronics', 'EC'),
  ('Mechanical', 'ME'),
  ('Civil', 'CE'),
  ('Information Technology', 'IT');

-- Create face_data table for storing face descriptors
CREATE TABLE public.face_data (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  descriptor JSONB NOT NULL,
  image_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(student_id)
);

-- Enable RLS
ALTER TABLE public.face_data ENABLE ROW LEVEL SECURITY;

-- Faculty can manage face data
CREATE POLICY "Faculty can manage face data"
ON public.face_data FOR ALL
USING (has_role(auth.uid(), 'faculty'::app_role));

-- Students can view own face data
CREATE POLICY "Students can view own face data"
ON public.face_data FOR SELECT
USING (student_id IN (
  SELECT id FROM students WHERE user_id = auth.uid()
));

-- Admins can manage face data
CREATE POLICY "Admins can manage face data"
ON public.face_data FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

-- Add trigger for updated_at
CREATE TRIGGER update_face_data_updated_at
BEFORE UPDATE ON public.face_data
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Add department_id to students table
ALTER TABLE public.students ADD COLUMN IF NOT EXISTS department_id UUID REFERENCES public.departments(id);

-- Add default secret code if not exists
INSERT INTO public.system_settings (key, value)
VALUES ('faculty_secret_code', '11111')
ON CONFLICT (key) DO NOTHING;