import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { ThemeProvider } from "@/components/theme-provider";

// Pages
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import NotFound from "./pages/NotFound";

// Admin Pages
import AdminDashboard from "./pages/dashboard/AdminDashboard";
import ManageStudents from "./pages/admin/ManageStudents";
import ManageFaculty from "./pages/admin/ManageFaculty";
import AdminSettings from "./pages/admin/AdminSettings";
import AdminAnalytics from "./pages/admin/AdminAnalytics";
import AdminTimetable from "./pages/admin/AdminTimetable";
import AttendanceExportPage from "./pages/admin/AttendanceExport";

// Faculty Pages
import FacultyDashboard from "./pages/dashboard/FacultyDashboard";
import FacultyAttendance from "./pages/faculty/FacultyAttendance";
import FacultyTasks from "./pages/faculty/FacultyTasks";
import FacultyCourses from "./pages/faculty/FacultyCourses";
import FacultyStudents from "./pages/faculty/FacultyStudents";
import FacultyTimetable from "./pages/faculty/FacultyTimetable";
import FacultyFaceAttendance from "./pages/faculty/FacultyFaceAttendance";

// Student Pages
import StudentDashboard from "./pages/dashboard/StudentDashboard";
import StudentAttendance from "./pages/student/StudentAttendance";
import StudentTasks from "./pages/student/StudentTasks";
import StudentTimetable from "./pages/student/StudentTimetable";
import StudentResults from "./pages/student/StudentResults";
import StudentCourses from "./pages/student/StudentCourses";
import StudentAnalytics from "./pages/student/StudentAnalytics";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <ThemeProvider defaultTheme="system" storageKey="vite-ui-theme">
        <BrowserRouter>
          <AuthProvider>
            <Routes>
              {/* Public Routes */}
              <Route path="/" element={<Index />} />
              <Route path="/auth" element={<Auth />} />

            {/* Admin Routes */}
            <Route
              path="/dashboard/admin"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/admin/students"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <ManageStudents />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/admin/faculty"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <ManageFaculty />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/admin/settings"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminSettings />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/admin/analytics"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminAnalytics />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/admin/timetable"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminTimetable />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/admin/attendance-export"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AttendanceExportPage />
                </ProtectedRoute>
              }
            />

            {/* Faculty Routes */}
            <Route
              path="/dashboard/faculty"
              element={
                <ProtectedRoute allowedRoles={['faculty']}>
                  <FacultyDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/faculty/attendance"
              element={
                <ProtectedRoute allowedRoles={['faculty']}>
                  <FacultyAttendance />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/faculty/tasks"
              element={
                <ProtectedRoute allowedRoles={['faculty']}>
                  <FacultyTasks />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/faculty/courses"
              element={
                <ProtectedRoute allowedRoles={['faculty']}>
                  <FacultyCourses />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/faculty/students"
              element={
                <ProtectedRoute allowedRoles={['faculty']}>
                  <FacultyStudents />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/faculty/timetable"
              element={
                <ProtectedRoute allowedRoles={['faculty']}>
                  <FacultyTimetable />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/faculty/face-attendance"
              element={
                <ProtectedRoute allowedRoles={['faculty']}>
                  <FacultyFaceAttendance />
                </ProtectedRoute>
              }
            />

            {/* Student Routes */}
            <Route
              path="/dashboard/student"
              element={
                <ProtectedRoute allowedRoles={['student']}>
                  <StudentDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/student/attendance"
              element={
                <ProtectedRoute allowedRoles={['student']}>
                  <StudentAttendance />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/student/tasks"
              element={
                <ProtectedRoute allowedRoles={['student']}>
                  <StudentTasks />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/student/timetable"
              element={
                <ProtectedRoute allowedRoles={['student']}>
                  <StudentTimetable />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/student/results"
              element={
                <ProtectedRoute allowedRoles={['student']}>
                  <StudentResults />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/student/courses"
              element={
                <ProtectedRoute allowedRoles={['student']}>
                  <StudentCourses />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/student/analytics"
              element={
                <ProtectedRoute allowedRoles={['student']}>
                  <StudentAnalytics />
                </ProtectedRoute>
              }
            />

            {/* Catch-all */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
        </BrowserRouter>
      </ThemeProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
