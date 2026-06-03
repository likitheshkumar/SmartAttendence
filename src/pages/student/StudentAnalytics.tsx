import React from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useAuth } from '@/contexts/AuthContext';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { format, startOfMonth, endOfMonth } from 'date-fns';
import { CalendarDays, TrendingUp, TrendingDown, CheckCircle, XCircle, Clock } from 'lucide-react';

const COLORS = ['hsl(142, 71%, 45%)', 'hsl(0, 84%, 60%)', 'hsl(38, 92%, 50%)'];

const StudentAnalytics: React.FC = () => {
  const { user } = useAuth();
  const currentMonth = new Date();
  const monthStart = startOfMonth(currentMonth);
  const today = new Date();

  // Fetch student data
  const { data: student } = useQuery({
    queryKey: ['student-profile', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('students')
        .select('id, name, roll_number, department_id')
        .eq('user_id', user?.id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!user?.id,
  });

  // Fetch attendance for all time
  const { data: attendance, isLoading: attendanceLoading } = useQuery({
    queryKey: ['student-all-attendance', student?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('attendance')
        .select('*, subject')
        .eq('student_id', student!.id)
        .order('date', { ascending: false });
      if (error) throw error;
      return data || [];
    },
    enabled: !!student?.id,
  });

  // Calculate attendance stats by subject
  const subjectStats = React.useMemo(() => {
    if (!attendance) return [];

    const stats: Record<string, { subject: string; conducted: number; attended: number }> = {};

    attendance.forEach((record) => {
      const subject = record.subject || 'General';
      if (!stats[subject]) {
        stats[subject] = { subject, conducted: 0, attended: 0 };
      }
      stats[subject].conducted++;
      if (record.status === 'present') {
        stats[subject].attended++;
      }
    });

    return Object.values(stats).map((s) => ({
      ...s,
      percentage: s.conducted > 0 ? Math.round((s.attended / s.conducted) * 100) : 0,
    }));
  }, [attendance]);

  // Overall stats
  const overallStats = React.useMemo(() => {
    if (!attendance) return { total: 0, present: 0, absent: 0, percentage: 0 };
    const present = attendance.filter((a) => a.status === 'present').length;
    const total = attendance.length;
    return {
      total,
      present,
      absent: total - present,
      percentage: total > 0 ? Math.round((present / total) * 100) : 0,
    };
  }, [attendance]);

  // Data for pie chart
  const pieData = [
    { name: 'Present', value: overallStats.present },
    { name: 'Absent', value: overallStats.absent },
  ];

  // Data for bar chart
  const barData = subjectStats.map((s) => ({
    subject: s.subject.length > 10 ? s.subject.slice(0, 10) + '...' : s.subject,
    percentage: s.percentage,
    fullName: s.subject,
  }));

  if (attendanceLoading) {
    return (
      <DashboardLayout>
        <div className="space-y-6">
          <Skeleton className="h-8 w-64" />
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-24" />
            ))}
          </div>
          <Skeleton className="h-80" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-xl md:text-2xl font-bold">Attendance Analytics</h1>
          <p className="text-sm text-muted-foreground">
            Complete attendance report for all time
          </p>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 md:gap-4">
          <Card>
            <CardContent className="p-3 md:pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs md:text-sm text-muted-foreground">Total Classes</p>
                  <p className="text-xl md:text-2xl font-bold">{overallStats.total}</p>
                </div>
                <CalendarDays className="h-5 w-5 md:h-8 md:w-8 text-muted-foreground" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-3 md:pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs md:text-sm text-muted-foreground">Present</p>
                  <p className="text-xl md:text-2xl font-bold text-success">{overallStats.present}</p>
                </div>
                <CheckCircle className="h-5 w-5 md:h-8 md:w-8 text-success" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-3 md:pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs md:text-sm text-muted-foreground">Absent</p>
                  <p className="text-xl md:text-2xl font-bold text-destructive">{overallStats.absent}</p>
                </div>
                <XCircle className="h-5 w-5 md:h-8 md:w-8 text-destructive" />
              </div>
            </CardContent>
          </Card>

          <Card className={overallStats.percentage >= 75 ? 'border-success' : 'border-warning'}>
            <CardContent className="p-3 md:pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs md:text-sm text-muted-foreground">Attendance %</p>
                  <p className={`text-xl md:text-2xl font-bold ${overallStats.percentage >= 75 ? 'text-success' : 'text-warning'}`}>
                    {overallStats.percentage}%
                  </p>
                </div>
                {overallStats.percentage >= 75 ? (
                  <TrendingUp className="h-5 w-5 md:h-8 md:w-8 text-success" />
                ) : (
                  <TrendingDown className="h-5 w-5 md:h-8 md:w-8 text-warning" />
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Pie Chart */}
          <Card>
            <CardHeader>
              <CardTitle>Overall Attendance</CardTitle>
              <CardDescription>Present vs Absent distribution</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="value"
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    >
                      {pieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Bar Chart */}
          <Card>
            <CardHeader>
              <CardTitle>Subject-wise Attendance</CardTitle>
              <CardDescription>Attendance percentage by subject</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-64">
                {barData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={barData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="subject" />
                      <YAxis domain={[0, 100]} />
                      <Tooltip
                        formatter={(value, name, props) => [
                          `${value}%`,
                          props.payload.fullName
                        ]}
                      />
                      <Bar dataKey="percentage" fill="hsl(217, 91%, 30%)" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-muted-foreground">
                    No attendance data available
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Detailed Table */}
        <Card>
          <CardHeader>
            <CardTitle>Subject-wise Details</CardTitle>
            <CardDescription>Detailed breakdown of attendance by subject</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Subject</TableHead>
                  <TableHead className="text-center">Classes Conducted</TableHead>
                  <TableHead className="text-center">Classes Attended</TableHead>
                  <TableHead className="text-center">Attendance %</TableHead>
                  <TableHead className="text-center">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {subjectStats.length > 0 ? (
                  subjectStats.map((stat) => (
                    <TableRow key={stat.subject}>
                      <TableCell className="font-medium">{stat.subject}</TableCell>
                      <TableCell className="text-center">{stat.conducted}</TableCell>
                      <TableCell className="text-center">{stat.attended}</TableCell>
                      <TableCell className="text-center">{stat.percentage}%</TableCell>
                      <TableCell className="text-center">
                        <Badge variant={stat.percentage >= 75 ? 'default' : 'destructive'}>
                          {stat.percentage >= 75 ? 'Good' : 'Low'}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center text-muted-foreground">
                      No attendance records found
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default StudentAnalytics;
