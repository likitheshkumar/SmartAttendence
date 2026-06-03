-- Allow authenticated users to insert their own role
CREATE POLICY "Users can insert their own role"
ON public.user_roles FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Allow authenticated users to insert their own student record
CREATE POLICY "Students can insert their own record"
ON public.students FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Allow authenticated users to insert their own faculty record
CREATE POLICY "Faculty can insert their own record"
ON public.faculty FOR INSERT
WITH CHECK (auth.uid() = user_id);
