import React, { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { StatCard } from '@/components/ui/stat-card';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Users, GraduationCap, ClipboardList, Settings, Download } from 'lucide-react';

const AdminDashboard: React.FC = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    totalStudents: 0,
    totalFaculty: 0,
    totalAttendance: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const [studentsRes, facultyRes, attendanceRes] = await Promise.all([
          supabase.from('students').select('id', { count: 'exact', head: true }),
          supabase.from('faculty').select('id', { count: 'exact', head: true }),
          supabase.from('attendance').select('id', { count: 'exact', head: true }),
        ]);

        setStats({
          totalStudents: studentsRes.count || 0,
          totalFaculty: facultyRes.count || 0,
          totalAttendance: attendanceRes.count || 0,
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
          <h1 className="text-3xl font-bold">Admin Dashboard</h1>
          <p className="text-muted-foreground">
            Welcome to admin control panel{user?.name ? `, ${user.name}` : ''}!
            {user?.department && ` • ${user.department} Department`}
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="Total Students"
            value={loading ? '...' : stats.totalStudents}
            icon={GraduationCap}
            variant="student"
            description="Registered students"
          />
          <StatCard
            title="Total Faculty"
            value={loading ? '...' : stats.totalFaculty}
            icon={Users}
            variant="faculty"
            description="Active faculty members"
          />
          <StatCard
            title="Attendance Records"
            value={loading ? '...' : stats.totalAttendance}
            icon={ClipboardList}
            variant="primary"
            description="Total records"
          />
          <StatCard
            title="System Status"
            value="Active"
            icon={Settings}
            variant="success"
            description="All systems operational"
          />
        </div>

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              <a href="/dashboard/admin/students" className="p-4 rounded-lg border border-border hover:bg-muted transition-colors">
                <GraduationCap className="h-8 w-8 text-student mb-2" />
                <h3 className="font-semibold">Manage Students</h3>
                <p className="text-sm text-muted-foreground">Add, edit, or remove students</p>
              </a>
              <a href="/dashboard/admin/faculty" className="p-4 rounded-lg border border-border hover:bg-muted transition-colors">
                <Users className="h-8 w-8 text-faculty mb-2" />
                <h3 className="font-semibold">Manage Faculty</h3>
                <p className="text-sm text-muted-foreground">Add, edit, or remove faculty</p>
              </a>
              <a href="/dashboard/admin/attendance-export" className="p-4 rounded-lg border border-border hover:bg-muted transition-colors">
                <Download className="h-8 w-8 text-primary mb-2" />
                <h3 className="font-semibold">Export Attendance</h3>
                <p className="text-sm text-muted-foreground">Generate Excel reports</p>
              </a>
              <a href="/dashboard/admin/settings" className="p-4 rounded-lg border border-border hover:bg-muted transition-colors">
                <Settings className="h-8 w-8 text-admin mb-2" />
                <h3 className="font-semibold">System Settings</h3>
                <p className="text-sm text-muted-foreground">Update secret code & settings</p>
              </a>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default AdminDashboard;
