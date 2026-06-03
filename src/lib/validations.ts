import { z } from 'zod';

export const adminLoginSchema = z.object({
  email: z.string().min(1, 'Email is required'),
  password: z.string().min(1, 'Password is required'),
});

export const facultyLoginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export const facultySignUpSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100, 'Name is too long'),
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  secretCode: z.string().min(1, 'Secret code is required'),
});

export const studentLoginSchema = z.object({
  rollNumber: z.string()
    .min(3, 'Roll number must be at least 3 characters')
    .max(20, 'Roll number is too long')
    .regex(/^[A-Z0-9]+$/i, 'Roll number can only contain letters and numbers'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export const studentSignUpSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100, 'Name is too long'),
  rollNumber: z.string()
    .min(3, 'Roll number must be at least 3 characters')
    .max(20, 'Roll number is too long')
    .regex(/^[A-Z0-9]+$/i, 'Roll number can only contain letters and numbers'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  departmentId: z.string().uuid('Please select a department'),
});

export type AdminLoginInput = z.infer<typeof adminLoginSchema>;
export type FacultyLoginInput = z.infer<typeof facultyLoginSchema>;
export type FacultySignUpInput = z.infer<typeof facultySignUpSchema>;
export type StudentLoginInput = z.infer<typeof studentLoginSchema>;
export type StudentSignUpInput = z.infer<typeof studentSignUpSchema>;
