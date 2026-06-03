import { supabase } from "@/integrations/supabase/client";
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_PUBLISHABLE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

// Create a non-persistent client specifically for admin use 
// to prevent auto-login of newly created users
const backgroundAuth = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false
  }
});

export type UserRole = 'admin' | 'faculty' | 'student';

export interface AuthUser {
  id: string;
  email: string;
  role: UserRole;
  name?: string;
  department?: string;
}

// Fixed admin credentials
const ADMIN_EMAIL = "admin@1234";
const ADMIN_PASSWORD = "1234";

interface AuthResult {
  user: AuthUser | null;
  error: string | null;
}

export async function signInAsAdmin(email: string, password: string): Promise<AuthResult> {
  if (email !== ADMIN_EMAIL || password !== ADMIN_PASSWORD) {
    return { user: null, error: "Invalid admin credentials" };
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: "admin@mits.ac.in",
    password: "admin1234secure",
  });

  if (error) {
    if (error.message.includes("Invalid login credentials")) {
      const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
        email: "admin@mits.ac.in",
        password: "admin1234secure",
        options: {
          data: { role: 'admin' }
        }
      });

      if (signUpError) {
        return { user: null, error: signUpError.message };
      }

      if (signUpData.user) {
        return {
          user: {
            id: signUpData.user.id,
            email: ADMIN_EMAIL,
            role: 'admin',
            department: 'System Administration' // Default department for admin
          },
          error: null
        };
      }
    }
    return { user: null, error: error.message };
  }

  if (data.user) {
    // Try to get admin profile data for department info
    const { data: profileData } = await supabase
      .from('profiles')
      .select('email')
      .eq('id', data.user.id)
      .maybeSingle();

    return {
      user: {
        id: data.user.id,
        email: ADMIN_EMAIL,
        role: 'admin',
        department: 'System Administration' // Default department for admin
      },
      error: null
    };
  }

  return { user: null, error: "Unknown error" };
}

export async function signInAsFaculty(email: string, password: string): Promise<AuthResult> {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    if (error.message.includes("Invalid login credentials")) {
      return { user: null, error: "Invalid email or password. Please check your credentials." };
    }
    return { user: null, error: error.message };
  }

  if (data.user) {
    const { data: roleData } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', data.user.id)
      .eq('role', 'faculty')
      .maybeSingle();

    if (!roleData) {
      await supabase.auth.signOut();
      return { user: null, error: "This account is not registered as faculty. Please use the correct login type." };
    }

    const { data: facultyData } = await supabase
      .from('faculty')
      .select('name, department')
      .eq('user_id', data.user.id)
      .maybeSingle();

    return {
      user: {
        id: data.user.id,
        email: data.user.email || email,
        role: 'faculty',
        name: facultyData?.name,
        department: facultyData?.department
      },
      error: null
    };
  }

  return { user: null, error: "Unknown error" };
}

export async function signUpAsFaculty(
  email: string,
  password: string,
  name: string,
  secretCode: string,
  adminMode = false
): Promise<AuthResult> {
  const trimmedEmail = email.trim().toLowerCase();

  // Choose which client to use based on adminMode
  const authClient = adminMode ? backgroundAuth : supabase;

  // Check if email already exists
  const { data: existingUser } = await supabase
    .from('faculty')
    .select('id')
    .eq('email', trimmedEmail)
    .maybeSingle();

  if (existingUser) {
    return { user: null, error: "An account with this email already exists. Please login instead." };
  }

  // Verify secret code (Skip if admin is creating the user)
  if (!adminMode) {
    const { data: settingsData } = await supabase
      .from('system_settings')
      .select('value')
      .eq('key', 'faculty_secret_code')
      .maybeSingle();

    if (!settingsData || settingsData.value !== secretCode) {
      return { user: null, error: "Invalid secret code. Please contact admin for the correct code." };
    }
  }

  const { data, error } = await authClient.auth.signUp({
    email: trimmedEmail,
    password,
    options: {
      emailRedirectTo: `${window.location.origin}/`,
      data: { role: 'faculty', name }
    }
  });

  if (error) {
    if (error.message.includes("already registered")) {
      return { user: null, error: "This email is already registered. Please login instead." };
    }
    return { user: null, error: error.message };
  }

  if (data.user) {
    // Wait for the trigger to finish creating the profile/role
    // We poll for up to 3 seconds
    let attempts = 0;
    while (attempts < 6) {
      const { data: roleData } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', data.user.id)
        .maybeSingle();

      if (roleData) {
        return {
          user: {
            id: data.user.id,
            email: email,
            role: 'faculty',
            name: name
          },
          error: null
        };
      }

      await new Promise(resolve => setTimeout(resolve, 500));
      attempts++;
    }

    return { user: null, error: "Registration timed out waiting for profile setup. Please try logging in." };
  }

  return { user: null, error: "Unknown error" };
}

export async function signInAsStudent(rollNumber: string, password: string): Promise<AuthResult> {
  const trimmedRollNumber = rollNumber.trim().toUpperCase();

  // First, find the email associated with this roll number using the new RPC
  const { data: studentEmail, error: fetchError } = await (supabase.rpc as any)('get_student_email_by_roll', { roll_no: trimmedRollNumber });

  if (fetchError || !studentEmail) {
    return { user: null, error: "Student not found with this roll number." };
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: studentEmail,
    password,
  });

  if (error) {
    if (error.message.includes("Invalid login credentials")) {
      return { user: null, error: "Invalid roll number or password. Please check your credentials or register if you haven't." };
    }
    return { user: null, error: error.message };
  }

  if (data.user) {
    const { data: roleData } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', data.user.id)
      .eq('role', 'student')
      .maybeSingle();

    if (!roleData) {
      await supabase.auth.signOut();
      return { user: null, error: "This account is not registered as a student." };
    }

    const { data: studentData } = await supabase
      .from('students')
      .select('name')
      .eq('user_id', data.user.id)
      .maybeSingle();

    return {
      user: {
        id: data.user.id,
        email: rollNumber,
        role: 'student',
        name: studentData?.name
      },
      error: null
    };
  }

  return { user: null, error: "Unknown error" };
}

export async function signUpAsStudent(
  rollNumber: string,
  password: string,
  name: string,
  departmentId: string,
  customEmail?: string,
  adminMode = false
): Promise<AuthResult> {
  const trimmedRollNumber = rollNumber.trim().toUpperCase();
  const studentEmail = customEmail?.trim() || `${trimmedRollNumber.toLowerCase()}@mits.ac.in`;

  // Choose which client to use based on adminMode
  const authClient = adminMode ? backgroundAuth : supabase;

  // Check if roll number already exists
  const { data: existingStudent } = await supabase
    .from('students')
    .select('id')
    .eq('roll_number', trimmedRollNumber)
    .maybeSingle();

  if (existingStudent) {
    return { user: null, error: "This roll number is already registered. Please login instead." };
  }

  const { data, error } = await authClient.auth.signUp({
    email: studentEmail,
    password,
    options: {
      emailRedirectTo: `${window.location.origin}/`,
      data: { role: 'student', name, rollNumber: trimmedRollNumber, departmentId }
    }
  });

  if (error) {
    if (error.message.includes("already registered")) {
      return { user: null, error: "This roll number is already registered. Please login instead." };
    }
    return { user: null, error: error.message };
  }

  if (data.user) {
    // Wait for the trigger to finish creating the profile/role (poll for 3s)
    let attempts = 0;
    while (attempts < 6) {
      const { data: roleData } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', data.user.id)
        .maybeSingle();

      if (roleData) {
        return {
          user: {
            id: data.user.id,
            email: rollNumber,
            role: 'student',
            name
          },
          error: null
        };
      }

      await new Promise(resolve => setTimeout(resolve, 500));
      attempts++;
    }

    return { user: null, error: "Registration timed out waiting for profile setup. Please try logging in." };
  }

  return { user: null, error: "Unknown error" };
}

export async function signOut(): Promise<void> {
  await supabase.auth.signOut();
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  const { data: { session } } = await supabase.auth.getSession();

  if (!session?.user) {
    return null;
  }

  const { data: roleData } = await supabase
    .from('user_roles')
    .select('role')
    .eq('user_id', session.user.id)
    .maybeSingle();

  if (roleData) {
    let name: string | undefined;
    let department: string | undefined;

    if (roleData.role === 'faculty') {
      const { data: facultyData } = await supabase
        .from('faculty')
        .select('name, department')
        .eq('user_id', session.user.id)
        .maybeSingle();
      name = facultyData?.name;
      department = facultyData?.department;
    } else if (roleData.role === 'student') {
      const { data: studentData } = await supabase
        .from('students')
        .select('name')
        .eq('user_id', session.user.id)
        .maybeSingle();
      name = studentData?.name;
    } else if (roleData.role === 'admin') {
      department = 'System Administration'; // Default department for admin
    }

    return {
      id: session.user.id,
      email: session.user.email || '',
      role: roleData.role as UserRole,
      name,
      department
    };
  }

  return null;
}
