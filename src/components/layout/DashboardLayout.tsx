import React from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { signOut } from '@/lib/auth';
import { useToast } from '@/hooks/use-toast';
import { ThemeToggle } from '@/components/theme-toggle';
import {
  Shield,
  GraduationCap,
  Users,
  LogOut,
  Home,
  Calendar,
  ClipboardList,
  BookOpen,
  BarChart3,
  Settings,
  UserPlus,
  UserMinus,
  Video,
  ArrowLeft,
  Camera,
  PieChart,
  Menu,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useState, useEffect } from 'react';

interface DashboardLayoutProps {
  children: React.ReactNode;
}

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({ children }) => {
  const { user, setUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  // Close sidebar on navigation on mobile
  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [location.pathname]);

  // Handle scroll for sticky header effects
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 0);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleLogout = async () => {
    await signOut();
    setUser(null);
    toast({
      title: "Logged out",
      description: "You have been logged out successfully",
    });
    navigate('/');
  };

  const getRoleIcon = () => {
    switch (user?.role) {
      case 'admin': return <Shield className="h-6 w-6" />;
      case 'faculty': return <Users className="h-6 w-6" />;
      case 'student': return <GraduationCap className="h-6 w-6" />;
      default: return null;
    }
  };

  const getRoleGradient = () => {
    switch (user?.role) {
      case 'admin': return 'gradient-admin';
      case 'faculty': return 'gradient-faculty';
      case 'student': return 'gradient-student';
      default: return 'gradient-primary';
    }
  };

  const getNavItems = () => {
    const baseItems = [
      { href: `/dashboard/${user?.role}`, icon: Home, label: 'Dashboard' },
    ];

    switch (user?.role) {
      case 'admin':
        return [
          ...baseItems,
          { href: '/dashboard/admin/students', icon: GraduationCap, label: 'Students' },
          { href: '/dashboard/admin/faculty', icon: Users, label: 'Faculty' },
          { href: '/dashboard/admin/analytics', icon: PieChart, label: 'Attendance' },
          { href: '/dashboard/admin/timetable', icon: Calendar, label: 'Timetable' },
          { href: '/dashboard/admin/settings', icon: Settings, label: 'Settings' },
        ];
      case 'faculty':
        return [
          ...baseItems,
          { href: '/dashboard/faculty/attendance', icon: ClipboardList, label: 'Attendance' },
          { href: '/dashboard/faculty/face-attendance', icon: Camera, label: 'Face Attendance' },
          { href: '/dashboard/faculty/timetable', icon: Calendar, label: 'My Timetable' },
          { href: '/dashboard/faculty/tasks', icon: Calendar, label: 'Tasks' },
          { href: '/dashboard/faculty/courses', icon: Video, label: 'Courses' },
          { href: '/dashboard/faculty/students', icon: GraduationCap, label: 'Students' },
        ];
      case 'student':
        return [
          ...baseItems,
          { href: '/dashboard/student/analytics', icon: PieChart, label: 'Attendance' },
          { href: '/dashboard/student/tasks', icon: Calendar, label: 'Tasks' },
          { href: '/dashboard/student/timetable', icon: BookOpen, label: 'Timetable' },
          { href: '/dashboard/student/results', icon: BarChart3, label: 'Results' },
          { href: '/dashboard/student/courses', icon: Video, label: 'Courses' },
        ];
      default:
        return baseItems;
    }
  };

  const handleBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate(`/dashboard/${user?.role}`);
    }
  };

  const isMainDashboard = location.pathname === `/dashboard/${user?.role}`;

  return (
    <div className="h-screen bg-background flex flex-col md:flex-row overflow-hidden relative">
      {/* Mobile Header */}
      <header className={cn(
        "md:hidden flex items-center justify-between px-6 py-4 z-40 sticky top-0 transition-all duration-300",
        isScrolled ? "bg-white/80 backdrop-blur-lg border-b border-border shadow-sm" : "bg-transparent"
      )}>
        <Button
          variant="ghost"
          size="icon"
          className="rounded-xl h-10 w-10 bg-white border border-border text-foreground hover:bg-secondary relative z-10"
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
        >
          {isMobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </Button>

        <div className="flex items-center gap-2 absolute left-1/2 -translate-x-1/2 pointer-events-none">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center shadow-lg overflow-hidden shrink-0">
            <img src="/app_logo.png" alt="Logo" className="w-full h-full object-cover scale-150" />
          </div>
          <span className="font-bold text-sm tracking-tight text-foreground whitespace-nowrap">New Gen Attendance</span>
        </div>

        {/* Placeholder to balance the centered logo */}
        <ThemeToggle />
      </header>

      {/* Sidebar Backdrop (Mobile) */}
      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 md:hidden transition-opacity"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={cn(
        "fixed inset-y-0 left-0 z-50 w-64 bg-card border-r border-border flex flex-col h-full transition-transform duration-300 ease-in-out md:relative md:translate-x-0 md:z-auto",
        isMobileMenuOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        {/* Logo */}
        <div className={`p-6 ${getRoleGradient()}`}>
          <div className="flex items-center gap-3 text-primary-foreground">
            <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center overflow-hidden shrink-0">
              <img src="/app_logo.png" alt="Logo" className="w-full h-full object-cover scale-150" />
            </div>
            <div className="min-w-0">
              <h1 className="font-bold text-lg truncate">New Gen Attendance</h1>
              <p className="text-xs opacity-80 capitalize">{user?.role} Portal</p>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4">
          <ul className="space-y-1">
            {getNavItems().map((item) => (
              <li key={item.href}>
                <Link
                  to={item.href}
                  className={cn(
                    "flex items-center gap-3 px-4 py-3 rounded-lg transition-colors",
                    location.pathname === item.href
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  <item.icon className="h-5 w-5" />
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {/* User info & logout */}
        <div className="p-4 border-t border-border space-y-3">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-full ${getRoleGradient()} flex items-center justify-center text-primary-foreground`}>
              {user?.email?.charAt(0).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{user?.email}</p>
              <p className="text-xs text-muted-foreground capitalize">{user?.role}</p>
            </div>
          </div>
          <div className="flex gap-2">
            <ThemeToggle />
            <Button
              variant="outline"
              className="flex-1"
              onClick={handleLogout}
            >
              <LogOut className="h-4 w-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-auto">
        <div className="p-4 md:p-8">
          {/* Back button for sub-pages */}
          {!isMainDashboard && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleBack}
              className="mb-4 -ml-2"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back
            </Button>
          )}
          {children}
        </div>
      </main>
    </div>
  );
};
