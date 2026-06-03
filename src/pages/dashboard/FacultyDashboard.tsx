import React, { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { StatCard } from '@/components/ui/stat-card';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Users, ClipboardList, Calendar, Video } from 'lucide-react';

const FacultyDashboard: React.FC = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    totalStudents: 0,
    todayAttendance: 0,
    activeTasks: 0,
    courses: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const today = new Date().toISOString().split('T')[0];
        
        const [studentsRes, attendanceRes, tasksRes, coursesRes] = await Promise.all([
          supabase.from('students').select('id', { count: 'exact', head: true }),
          supabase.from('attendance').select('id', { count: 'exact', head: true }).eq('date', today),
          supabase.from('tasks').select('id', { count: 'exact', head: true }),
          supabase.from('skill_courses').select('id', { count: 'exact', head: true }),
        ]);

        setStats({
          totalStudents: studentsRes.count || 0,
          todayAttendance: attendanceRes.count || 0,
          activeTasks: tasksRes.count || 0,
          courses: coursesRes.count || 0,
        });
      } catch (error) {
        console.error('Error fetching stats:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-bold">Faculty Dashboard</h1>
          <p className="text-muted-foreground">
            Welcome back{user?.name ? `, ${user.name}` : ''}! 
            {user?.department && ` • ${user.department} Department`}
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="Total Students"
            value={loading ? '...' : stats.totalStudents}
            icon={Users}
            variant="student"
          />
          <StatCard
            title="Today's Attendance"
            value={loading ? '...' : stats.todayAttendance}
            icon={ClipboardList}
            variant="success"
            description="Students marked today"
          />
          <StatCard
            title="Active Tasks"
            value={loading ? '...' : stats.activeTasks}
            icon={Calendar}
            variant="warning"
          />
          <StatCard
            title="Courses"
            value={loading ? '...' : stats.courses}
            icon={Video}
            variant="primary"
          />
        </div>

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-4">
              <a href="/dashboard/faculty/attendance" className="p-4 rounded-lg border border-border hover:bg-muted transition-colors">
                <ClipboardList className="h-8 w-8 text-success mb-2" />
                <h3 className="font-semibold">Mark Attendance</h3>
                <p className="text-sm text-muted-foreground">Record today's attendance</p>
              </a>
              <a href="/dashboard/faculty/tasks" className="p-4 rounded-lg border border-border hover:bg-muted transition-colors">
                <Calendar className="h-8 w-8 text-warning mb-2" />
                <h3 className="font-semibold">Assign Tasks</h3>
                <p className="text-sm text-muted-foreground">Create new assignments</p>
              </a>
              <a href="/dashboard/faculty/courses" className="p-4 rounded-lg border border-border hover:bg-muted transition-colors">
                <Video className="h-8 w-8 text-primary mb-2" />
                <h3 className="font-semibold">Manage Courses</h3>
                <p className="text-sm text-muted-foreground">Add skill development content</p>
              </a>
              <a href="/dashboard/faculty/students" className="p-4 rounded-lg border border-border hover:bg-muted transition-colors">
                <Users className="h-8 w-8 text-student mb-2" />
                <h3 className="font-semibold">View Students</h3>
                <p className="text-sm text-muted-foreground">See student details</p>
              </a>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default FacultyDashboard;
