import React, { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { StatCard } from '@/components/ui/stat-card';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';
import { ClipboardList, Calendar, BookOpen, BarChart3, Video, CheckCircle, Clock, TrendingUp, Search, User, Mail, Phone, MapPin, GraduationCap, Users } from 'lucide-react';
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";

const StudentDashboard: React.FC = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    attendancePercentage: 0,
    pendingTasks: 0,
    enrolledCourses: 0,
    avgMarks: 0,
  });
  const [studentId, setStudentId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [courses, setCourses] = useState<any[]>([]);
  
  // Student profile state
  const [studentProfile, setStudentProfile] = useState<any>(null);
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  const getYouTubeId = (url: string | null) => {
    if (!url) return null;
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
    const match = url.match(regExp);
    return (match && match[2].length === 11) ? match[2] : null;
  };

  // Handle student profile view
  const handleViewProfile = async () => {
    if (!studentId) return;
    
    try {
      const { data, error } = await supabase
        .from('students')
        .select('*')
        .eq('id', studentId)
        .single();

      if (error) throw error;
      
      setStudentProfile(data);
      setIsProfileOpen(true);
    } catch (error) {
      console.error('Error loading profile:', error);
    }
  };

  // Close profile modal
  const handleCloseProfile = () => {
    setIsProfileOpen(false);
    setStudentProfile(null);
  };

  useEffect(() => {
    const fetchStudentData = async () => {
      if (!user?.id) return;

      try {
        // Get student record
        const { data: studentData } = await supabase
          .from('students')
          .select('id')
          .eq('user_id', user.id)
          .single();

        if (!studentData) {
          setLoading(false);
          return;
        }

        setStudentId(studentData.id);

        // Fetch stats
        const [attendanceRes, totalAttendanceRes, tasksRes, enrollmentsRes, resultsRes] = await Promise.all([
          supabase.from('attendance').select('status').eq('student_id', studentData.id).eq('status', 'present'),
          supabase.from('attendance').select('id', { count: 'exact', head: true }).eq('student_id', studentData.id),
          supabase.from('student_tasks').select('id', { count: 'exact', head: true }).eq('student_id', studentData.id).eq('status', 'pending'),
          supabase.from('enrollments').select('id', { count: 'exact', head: true }).eq('student_id', studentData.id),
          supabase.from('exam_results').select('marks_obtained, total_marks').eq('student_id', studentData.id),
        ]);

        const presentCount = attendanceRes.data?.length || 0;
        const totalCount = totalAttendanceRes.count || 0;
        const attendancePercentage = totalCount > 0 ? Math.round((presentCount / totalCount) * 100) : 0;

        let avgMarks = 0;
        if (resultsRes.data && resultsRes.data.length > 0) {
          const totalPercentage = resultsRes.data.reduce((sum, r) => sum + (r.marks_obtained / r.total_marks) * 100, 0);
          avgMarks = Math.round(totalPercentage / resultsRes.data.length);
        }

        setStats({
          attendancePercentage,
          pendingTasks: tasksRes.count || 0,
          enrolledCourses: enrollmentsRes.count || 0,
          avgMarks,
        });

        // Fetch some featured courses
        const { data: coursesData } = await supabase
          .from('skill_courses')
          .select('*')
          .limit(3);

        setCourses(coursesData || []);
      } catch (error) {
        console.error('Error fetching student data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchStudentData();
  }, [user?.id]);

  return (
    <DashboardLayout>
      <div className="max-w-[1400px] mx-auto space-y-12 pb-12 animate-in fade-in slide-in-from-bottom-8 duration-1000">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-[10px] font-bold text-primary uppercase tracking-wider">
              Academic Portal Connected
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">
              Student Dashboard
            </h1>
            <p className="text-muted-foreground">Your academic overview and matrix status.</p>
          </div>

          <div className="flex items-center gap-3">
            <Button 
              variant="outline" 
              onClick={handleViewProfile}
              className="flex items-center gap-2"
            >
              <User className="h-4 w-4" />
              My Profile
            </Button>
            <div className="flex items-center gap-3 bg-card border border-border/50 p-4 rounded-[1.5rem] shadow-sm">
              <div className="p-3 rounded-xl bg-primary/5 text-primary">
                <Clock className="h-5 w-5" />
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider leading-none mb-1">Current Sync</span>
                <span className="text-sm font-semibold">{new Date().toLocaleDateString()}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Primary Stats Matrix */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {[
            {
              title: "Attendance",
              val: loading ? '...' : `${stats.attendancePercentage}%`,
              icon: ClipboardList,
              color: stats.attendancePercentage >= 75 ? 'text-emerald-500' : 'text-amber-500',
              bg: stats.attendancePercentage >= 75 ? 'bg-emerald-500/10' : 'bg-amber-500/10',
              desc: stats.attendancePercentage >= 75 ? 'Good standing' : 'Needs improvement'
            },
            { title: "Pending Tasks", val: loading ? '...' : stats.pendingTasks, icon: Calendar, color: 'text-orange-500', bg: 'bg-orange-500/10', desc: 'Tasks awaiting' },
            { title: "Enrolled Courses", val: loading ? '...' : stats.enrolledCourses, icon: Video, color: 'text-indigo-500', bg: 'bg-indigo-500/10', desc: 'Active modules' },
            { title: "Average Marks", val: loading ? '...' : `${stats.avgMarks}%`, icon: BarChart3, color: 'text-purple-500', bg: 'bg-purple-500/10', desc: 'Current rank' },
          ].map((stat, i) => (
            <Card key={i} className="border border-border/50 bg-card rounded-2xl overflow-hidden group hover:shadow-md transition-all duration-300">
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div className="space-y-4">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{stat.title}</p>
                    <p className={cn("text-3xl font-bold", stat.color)}>{stat.val}</p>
                    <p className="text-[10px] text-muted-foreground/60 font-medium">{stat.desc}</p>
                  </div>
                  <div className={cn("p-3 rounded-xl", stat.bg)}>
                    <stat.icon className={cn("h-6 w-6", stat.color)} />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Detailed Insight Deck */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Attendance Analysis */}
          <Card className="lg:col-span-7 border border-border/50 bg-card rounded-2xl overflow-hidden shadow-sm">
            <CardHeader className="p-6 border-b border-border/50 bg-muted/30">
              <div className="flex items-center justify-between">
                <CardTitle className="text-xl font-bold flex items-center gap-3">
                  <TrendingUp className="h-5 w-5 text-primary" />
                  Attendance Progress
                </CardTitle>
                <Badge variant="outline" className="font-bold text-[10px] tracking-wider uppercase">Real-time Data</Badge>
              </div>
            </CardHeader>
            <CardContent className="p-8 space-y-8">
              <div className="space-y-4">
                <div className="flex items-end justify-between">
                  <div className="space-y-1">
                    <h3 className="text-sm font-semibold text-muted-foreground">Monthly Persistence Rate</h3>
                    <p className="text-5xl font-bold tracking-tight">{stats.attendancePercentage}%</p>
                  </div>
                  <div className="text-right">
                    <div className="h-2 w-48 bg-muted rounded-full overflow-hidden">
                      <div
                        className={cn("h-full bg-primary transition-all duration-1000", stats.attendancePercentage < 75 && "bg-amber-500")}
                        style={{ width: `${stats.attendancePercentage}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-muted/50 border border-border/30 flex flex-col gap-2">
                  <CheckCircle className="h-4 w-4 text-emerald-500" />
                  <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground/60">Current Status</span>
                  <p className="font-bold text-base">{stats.attendancePercentage >= 75 ? 'Target Achieved' : 'Action Required'}</p>
                </div>
                <div className="p-4 rounded-xl bg-muted/50 border border-border/30 flex flex-col gap-2">
                  <Search className="h-4 w-4 text-primary" />
                  <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground/60">Institutional Rank</span>
                  <p className="font-bold text-base">Top 15%</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Rapid Access Ports */}
          <Card className="lg:col-span-5 border border-border/50 bg-card rounded-2xl overflow-hidden shadow-sm">
            <CardHeader className="p-6 border-b border-border/50 bg-muted/30">
              <CardTitle className="text-xl font-bold">Quick Navigation</CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <div className="grid grid-cols-2 gap-4">
                {[
                  { href: "/dashboard/student/attendance", icon: ClipboardList, color: 'text-emerald-500', label: 'ATTENDANCE', bg: 'bg-emerald-500/5' },
                  { href: "/dashboard/student/tasks", icon: Calendar, color: 'text-orange-500', label: 'TASKS', bg: 'bg-orange-500/5' },
                  { href: "/dashboard/student/timetable", icon: BookOpen, color: 'text-indigo-500', label: 'TIMETABLE', bg: 'bg-indigo-500/5' },
                  { href: "/dashboard/student/results", icon: BarChart3, color: 'text-purple-500', label: 'RESULTS', bg: 'bg-purple-500/5' },
                  { href: "/dashboard/student/courses", icon: Video, color: 'text-blue-500', label: 'COURSES', bg: 'bg-blue-500/5' },
                  { href: "/dashboard/student/analytics", icon: TrendingUp, color: 'text-primary', label: 'ANALYTICS', bg: 'bg-primary/5' },
                ].map((item, i) => (
                  <a
                    key={i}
                    href={item.href}
                    className="group flex flex-col items-center justify-center p-4 rounded-xl bg-card border border-border hover:bg-muted hover:border-primary/20 transition-all duration-300"
                  >
                    <div className={cn("p-3 rounded-xl mb-3 transition-transform duration-300 group-hover:scale-110", item.bg)}>
                      <item.icon className={cn("h-6 w-6", item.color)} />
                    </div>
                    <span className="text-[10px] font-bold tracking-wider text-muted-foreground group-hover:text-foreground">{item.label}</span>
                  </a>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Featured Courses Section */}
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold tracking-tight">Featured Courses</h2>
            <a href="/dashboard/student/courses" className="text-sm font-semibold text-primary hover:underline">View all courses</a>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-start">
            {courses.length > 0 ? (
              courses.map((course) => {
                const youtubeId = getYouTubeId(course.video_url);
                const thumbnailUrl = youtubeId
                  ? `https://img.youtube.com/vi/${youtubeId}/maxresdefault.jpg`
                  : null;

                return (
                  <Card key={course.id} className="border border-border/50 bg-card rounded-2xl overflow-hidden group hover:shadow-lg transition-all duration-300">
                    <div className="aspect-video w-full overflow-hidden bg-muted relative">
                      {thumbnailUrl ? (
                        <img
                          src={thumbnailUrl}
                          alt={course.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center">
                          <Video className="h-10 w-10 text-primary/40" />
                        </div>
                      )}
                      <div className="absolute inset-0 bg-black/20 group-hover:bg-black/0 transition-colors" />
                    </div>
                    <CardContent className="p-5 space-y-3">
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary" className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5">Recommended</Badge>
                      </div>
                      <h3 className="font-bold text-lg leading-snug group-hover:text-primary transition-colors line-clamp-1">
                        {course.title}
                      </h3>
                      <p className="text-sm text-muted-foreground line-clamp-2 leading-relaxed">
                        {course.description || 'Enhance your skills with our curated curriculum.'}
                      </p>
                      <Button asChild className="w-full rounded-xl mt-2 font-bold shadow-sm shadow-primary/20">
                        <a href={`/dashboard/student/courses`}>Start Learning</a>
                      </Button>
                    </CardContent>
                  </Card>
                );
              })
            ) : (
              [1, 2, 3].map((i) => (
                <div key={i} className="rounded-2xl border border-border/20 bg-muted/20 aspect-[16/14] animate-pulse" />
              ))
            )}
          </div>
        </div>

        {/* Student Profile Dialog */}
        <Dialog open={isProfileOpen} onOpenChange={setIsProfileOpen}>
          <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <User className="h-5 w-5" />
                My Profile
              </DialogTitle>
            </DialogHeader>
            
            {studentProfile && (
              <div className="space-y-6">
                {/* Basic Information */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                        <User className="h-6 w-6 text-primary" />
                      </div>
                      <div>
                        <h3 className="text-lg font-semibold">{studentProfile.name}</h3>
                        <p className="text-sm text-muted-foreground">{studentProfile.roll_number}</p>
                      </div>
                    </div>
                    
                    <div className="space-y-3">
                      <div className="flex items-center gap-2">
                        <Mail className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm">{studentProfile.email || 'No email'}</span>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <Phone className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm">{studentProfile.phone || 'No phone'}</span>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <MapPin className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm">{studentProfile.address || 'No address'}</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label className="text-xs text-muted-foreground">Year</Label>
                        <p className="font-medium">{studentProfile.year || '-'}</p>
                      </div>
                      <div>
                        <Label className="text-xs text-muted-foreground">Department</Label>
                        <p className="font-medium">{studentProfile.department || '-'}</p>
                      </div>
                      <div>
                        <Label className="text-xs text-muted-foreground">Section</Label>
                        <p className="font-medium">{studentProfile.section || '-'}</p>
                      </div>
                      <div>
                        <Label className="text-xs text-muted-foreground">Semester</Label>
                        <p className="font-medium">{studentProfile.semester || '-'}</p>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label className="text-xs text-muted-foreground">Gender</Label>
                        <p className="font-medium">{studentProfile.gender || '-'}</p>
                      </div>
                      <div>
                        <Label className="text-xs text-muted-foreground">Status</Label>
                        <p className="font-medium">{studentProfile.status || 'Active'}</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Academic Information */}
                <div className="space-y-4">
                  <h4 className="text-sm font-semibold flex items-center gap-2">
                    <GraduationCap className="h-4 w-4" />
                    Academic Information
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label className="text-xs text-muted-foreground">Date of Birth</Label>
                      <p className="font-medium">
                        {studentProfile.date_of_birth 
                          ? new Date(studentProfile.date_of_birth).toLocaleDateString()
                          : '-'
                        }
                      </p>
                    </div>
                    <div>
                      <Label className="text-xs text-muted-foreground">Admission Date</Label>
                      <p className="font-medium">
                        {studentProfile.admission_date 
                          ? new Date(studentProfile.admission_date).toLocaleDateString()
                          : '-'
                        }
                      </p>
                    </div>
                  </div>
                </div>

                {/* Guardian Information */}
                <div className="space-y-4">
                  <h4 className="text-sm font-semibold flex items-center gap-2">
                    <Users className="h-4 w-4" />
                    Guardian Information
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label className="text-xs text-muted-foreground">Guardian Name</Label>
                      <p className="font-medium">{studentProfile.guardian_name || '-'}</p>
                    </div>
                    <div>
                      <Label className="text-xs text-muted-foreground">Guardian Phone</Label>
                      <p className="font-medium">{studentProfile.guardian_phone || '-'}</p>
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex justify-end gap-2 pt-4 border-t">
                  <Button variant="outline" onClick={handleCloseProfile}>
                    Close
                  </Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
};

export default StudentDashboard;
