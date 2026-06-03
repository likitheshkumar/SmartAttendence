import React, { useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useDepartments } from '@/hooks/useDepartments';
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
  LineChart,
  Line,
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
import { format, startOfMonth, subMonths, eachDayOfInterval, parseISO, startOfDay } from 'date-fns';
import { StatCard } from '@/components/ui/stat-card';
import { Users, GraduationCap, CheckCircle, XCircle, TrendingUp, Calendar } from 'lucide-react';

const COLORS = ['hsl(142, 71%, 45%)', 'hsl(0, 84%, 60%)', 'hsl(38, 92%, 50%)', 'hsl(217, 91%, 30%)'];

const AdminAnalytics: React.FC = () => {
  const [selectedDepartment, setSelectedDepartment] = useState<string>('all');
  const [selectedMonth, setSelectedMonth] = useState<string>(format(new Date(), 'yyyy-MM'));
  const { data: departments = [] } = useDepartments();

  const monthStart = startOfMonth(parseISO(selectedMonth + '-01'));
  const monthEnd = new Date(monthStart.getFullYear(), monthStart.getMonth() + 1, 0);

  // Fetch all students
  const { data: students = [], isLoading: studentsLoading } = useQuery({
    queryKey: ['all-students', selectedDepartment],
    queryFn: async () => {
      let query = supabase.from('students').select('id, name, roll_number, department_id');
      if (selectedDepartment !== 'all') {
        query = query.eq('department_id', selectedDepartment);
      }
      const { data, error } = await query;
      if (error) throw error;
      return data || [];
    },
  });

  // Fetch all faculty
  const { data: faculty = [] } = useQuery({
    queryKey: ['all-faculty'],
    queryFn: async () => {
      const { data, error } = await supabase.from('faculty').select('id, name');
      if (error) throw error;
      return data || [];
    },
  });

  // Fetch attendance for all time
  const { data: attendance = [], isLoading: attendanceLoading } = useQuery({
    queryKey: ['admin-attendance-all', selectedDepartment],
    queryFn: async () => {
      const studentIds = students.map((s) => s.id);
      if (studentIds.length === 0) return [];

      let query = supabase
        .from('attendance')
        .select('*')
        .in('student_id', studentIds);

      const { data, error } = await query.order('date', { ascending: false });

      if (error) throw error;
      return data || [];
    },
    enabled: students.length > 0,
  });

  // Calculate overall stats
  const overallStats = React.useMemo(() => {
    const total = attendance.length;
    const present = attendance.filter((a) => a.status === 'present').length;
    return {
      totalClasses: total,
      present,
      absent: total - present,
      percentage: total > 0 ? Math.round((present / total) * 100) : 0,
    };
  }, [attendance]);

  // Calculate department-wise stats
  const departmentStats = React.useMemo(() => {
    const stats: Record<string, { name: string; total: number; present: number }> = {};
    
    students.forEach((student) => {
      const dept = departments.find((d) => d.id === student.department_id);
      const deptName = dept?.name || 'Unknown';
      if (!stats[deptName]) {
        stats[deptName] = { name: deptName, total: 0, present: 0 };
      }
    });

    attendance.forEach((record) => {
      const student = students.find((s) => s.id === record.student_id);
      if (student) {
        const dept = departments.find((d) => d.id === student.department_id);
        const deptName = dept?.name || 'Unknown';
        if (stats[deptName]) {
          stats[deptName].total++;
          if (record.status === 'present') {
            stats[deptName].present++;
          }
        }
      }
    });

    return Object.values(stats).map((s) => ({
      ...s,
      percentage: s.total > 0 ? Math.round((s.present / s.total) * 100) : 0,
    }));
  }, [attendance, students, departments]);

  // Daily attendance trend
  const dailyTrend = React.useMemo(() => {
    const days = eachDayOfInterval({ start: monthStart, end: new Date() > monthEnd ? monthEnd : new Date() });
    
    return days.map((day) => {
      const dayStr = format(day, 'yyyy-MM-dd');
      const dayRecords = attendance.filter((a) => a.date === dayStr);
      const present = dayRecords.filter((a) => a.status === 'present').length;
      const total = dayRecords.length;
      
      return {
        date: format(day, 'dd'),
        fullDate: format(day, 'MMM dd'),
        present,
        absent: total - present,
        percentage: total > 0 ? Math.round((present / total) * 100) : 0,
      };
    });
  }, [attendance, monthStart, monthEnd]);

  // Student-wise stats
  const studentStats = React.useMemo(() => {
    return students.map((student) => {
      const studentAttendance = attendance.filter((a) => a.student_id === student.id);
      const present = studentAttendance.filter((a) => a.status === 'present').length;
      const total = studentAttendance.length;
      
      return {
        ...student,
        department: departments.find((d) => d.id === student.department_id)?.name || 'Unknown',
        total,
        present,
        absent: total - present,
        percentage: total > 0 ? Math.round((present / total) * 100) : 0,
      };
    }).sort((a, b) => b.percentage - a.percentage);
  }, [students, attendance, departments]);

  // Pie chart data
  const pieData = [
    { name: 'Present', value: overallStats.present },
    { name: 'Absent', value: overallStats.absent },
  ];

  const months = Array.from({ length: 6 }, (_, i) => {
    const date = subMonths(new Date(), i);
    return { value: format(date, 'yyyy-MM'), label: format(date, 'MMMM yyyy') };
  });

  if (studentsLoading || attendanceLoading) {
    return (
      <DashboardLayout>
        <div className="space-y-6">
          <Skeleton className="h-8 w-64" />
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-24" />
            ))}
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">Analytics Dashboard</h1>
            <p className="text-muted-foreground">System-wide attendance analytics and reports</p>
          </div>
          
          <div className="flex gap-4">
            <Select value={selectedMonth} onValueChange={setSelectedMonth}>
              <SelectTrigger className="w-48">
                <SelectValue placeholder="Select month" />
              </SelectTrigger>
              <SelectContent>
                {months.map((m) => (
                  <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            
            <Select value={selectedDepartment} onValueChange={setSelectedDepartment}>
              <SelectTrigger className="w-48">
                <SelectValue placeholder="All Departments" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Departments</SelectItem>
                {departments.map((d) => (
                  <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="Total Students"
            value={students.length}
            icon={GraduationCap}
            variant="student"
          />
          <StatCard
            title="Total Faculty"
            value={faculty.length}
            icon={Users}
            variant="faculty"
          />
          <StatCard
            title="Attendance Records"
            value={overallStats.totalClasses}
            icon={Calendar}
            variant="primary"
          />
          <StatCard
            title="Overall Attendance"
            value={`${overallStats.percentage}%`}
            icon={TrendingUp}
            description={overallStats.percentage >= 75 ? 'Good standing' : 'Needs attention'}
            variant={overallStats.percentage >= 75 ? 'success' : 'warning'}
          />
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Overall Pie Chart */}
          <Card>
            <CardHeader>
              <CardTitle>Overall Attendance Distribution</CardTitle>
              <CardDescription>Present vs Absent for {format(parseISO(selectedMonth + '-01'), 'MMMM yyyy')}</CardDescription>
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

          {/* Department-wise Bar Chart */}
          <Card>
            <CardHeader>
              <CardTitle>Department-wise Attendance</CardTitle>
              <CardDescription>Attendance percentage by department</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-64">
                {departmentStats.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={departmentStats}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                      <YAxis domain={[0, 100]} />
                      <Tooltip formatter={(value) => [`${value}%`, 'Attendance']} />
                      <Bar dataKey="percentage" fill="hsl(217, 91%, 30%)" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-muted-foreground">
                    No data available
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Daily Trend Line Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Daily Attendance Trend</CardTitle>
            <CardDescription>Attendance percentage over time</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              {dailyTrend.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={dailyTrend}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis domain={[0, 100]} />
                    <Tooltip 
                      labelFormatter={(label, payload) => payload?.[0]?.payload?.fullDate || label}
                      formatter={(value) => [`${value}%`, 'Attendance']}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="percentage" 
                      stroke="hsl(217, 91%, 30%)" 
                      strokeWidth={2}
                      dot={{ fill: 'hsl(217, 91%, 30%)', strokeWidth: 2, r: 3 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-muted-foreground">
                  No data available
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Student-wise Table */}
        <Card>
          <CardHeader>
            <CardTitle>Student-wise Attendance</CardTitle>
            <CardDescription>Individual student attendance records</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Roll Number</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Department</TableHead>
                    <TableHead className="text-center">Total Classes</TableHead>
                    <TableHead className="text-center">Present</TableHead>
                    <TableHead className="text-center">Absent</TableHead>
                    <TableHead className="text-center">Attendance %</TableHead>
                    <TableHead className="text-center">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {studentStats.slice(0, 20).map((student) => (
                    <TableRow key={student.id}>
                      <TableCell className="font-mono">{student.roll_number}</TableCell>
                      <TableCell>{student.name}</TableCell>
                      <TableCell>{student.department}</TableCell>
                      <TableCell className="text-center">{student.total}</TableCell>
                      <TableCell className="text-center text-success">{student.present}</TableCell>
                      <TableCell className="text-center text-destructive">{student.absent}</TableCell>
                      <TableCell className="text-center font-medium">{student.percentage}%</TableCell>
                      <TableCell className="text-center">
                        <Badge variant={student.percentage >= 75 ? 'default' : student.percentage >= 50 ? 'secondary' : 'destructive'}>
                          {student.percentage >= 75 ? 'Good' : student.percentage >= 50 ? 'Average' : 'Low'}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                  {studentStats.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center text-muted-foreground">
                        No student records found
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default AdminAnalytics;
