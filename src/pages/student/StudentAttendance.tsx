import React, { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Loader2, BarChart3 } from 'lucide-react';

interface AttendanceRecord {
  id: string;
  date: string;
  status: string;
  subject: string | null;
}

interface SubjectSummary {
  subject: string;
  conducted: number;
  attended: number;
  percentage: number;
}

const StudentAttendance: React.FC = () => {
  const { user } = useAuth();
  const [subjectSummaries, setSubjectSummaries] = useState<SubjectSummary[]>([]);
  const [stats, setStats] = useState({ present: 0, absent: 0, late: 0, total: 0 });
  const [loading, setLoading] = useState(true);

  const { toast } = useToast();

  useEffect(() => {
    const fetchAttendance = async () => {
      if (!user?.id) return;

      try {
        // Get student ID
        const { data: studentData } = await supabase
          .from('students')
          .select('id')
          .eq('user_id', user.id)
          .single();

        if (!studentData) {
          setLoading(false);
          return;
        }

        // Get attendance records
        const { data, error } = await supabase
          .from('attendance')
          .select('*')
          .eq('student_id', studentData.id)
          .order('date', { ascending: false });

        if (error) throw error;

        const records = data || [];

        // Calculate global stats
        const present = records.filter((a) => a.status === 'present').length;
        const absent = records.filter((a) => a.status === 'absent').length;
        const late = records.filter((a) => a.status === 'late').length;
        setStats({ present, absent, late, total: records.length });

        // Calculate subject-wise summaries
        const summaryMap: Record<string, { conducted: number; attended: number }> = {};

        records.forEach((record) => {
          const sub = record.subject || 'Unknown';
          if (!summaryMap[sub]) {
            summaryMap[sub] = { conducted: 0, attended: 0 };
          }
          summaryMap[sub].conducted++;
          if (record.status === 'present' || record.status === 'late') {
            summaryMap[sub].attended++;
          }
        });

        const summaries: SubjectSummary[] = Object.entries(summaryMap).map(([subject, data]) => ({
          subject,
          conducted: data.conducted,
          attended: data.attended,
          percentage: Math.round((data.attended / data.conducted) * 100),
        })).sort((a, b) => a.subject.localeCompare(b.subject));

        setSubjectSummaries(summaries);
      } catch (error: any) {
        toast({
          title: "Error",
          description: error.message,
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    };

    fetchAttendance();
  }, [user?.id]);

  const globalPercentage = stats.total > 0 ? Math.round(((stats.present + stats.late) / stats.total) * 100) : 0;

  return (
    <DashboardLayout>
      <div className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
          <div>
            <h1 className="text-2xl font-black tracking-tighter text-foreground uppercase">Attendance</h1>
            <p className="text-muted-foreground font-bold text-sm uppercase opacity-70">Subject-wise Summary</p>
          </div>
          <div className="bg-primary/10 border-2 border-primary/20 rounded-lg px-4 py-2 flex items-center gap-3">
            <span className="text-xs font-black text-muted-foreground uppercase tracking-widest">Total Rate</span>
            <span className="text-xl font-black text-primary">{globalPercentage}%</span>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-10 w-10 animate-spin text-primary" />
          </div>
        ) : (
          <Card className="border-none shadow-xl bg-card/30 backdrop-blur-md overflow-hidden ring-2 ring-foreground/20">
            <CardHeader className="bg-primary/5 py-3 border-b-2 border-foreground/20">
              <CardTitle className="flex items-center gap-2 text-sm font-black uppercase tracking-tight text-primary/80">
                <BarChart3 className="h-4 w-4" />
                Performance Analysis
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="border-b-2 border-foreground/20 bg-muted/50">
                    <TableHead className="font-black border-r border-foreground/10 uppercase text-[10px] py-3 pl-4">Subject</TableHead>
                    <TableHead className="font-black text-center border-r border-foreground/10 uppercase text-[10px]">Conducted</TableHead>
                    <TableHead className="font-black text-center border-r border-foreground/10 uppercase text-[10px]">Attended</TableHead>
                    <TableHead className="font-black text-center uppercase text-[10px]">Rate</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {subjectSummaries.map((summary) => (
                    <TableRow key={summary.subject} className="border-b border-foreground/10 last:border-b-0 hover:bg-white/5 transition-colors">
                      <TableCell className="font-black text-xs border-r border-foreground/5 py-3 pl-4 uppercase tracking-tighter">
                        {summary.subject}
                      </TableCell>
                      <TableCell className="font-bold text-center text-sm border-r border-foreground/5">
                        {summary.conducted}
                      </TableCell>
                      <TableCell className="font-bold text-center text-sm border-r border-foreground/5 text-success">
                        {summary.attended}
                      </TableCell>
                      <TableCell className="text-center py-2 px-2">
                        <div className="flex items-center justify-center gap-2">
                          <span className={`text-sm font-black w-8 text-right ${summary.percentage < 75 ? 'text-destructive' : 'text-primary'}`}>
                            {summary.percentage}%
                          </span>
                          <div className="flex-1 max-w-[60px] hidden sm:block">
                            <Progress
                              value={summary.percentage}
                              className={`h-1.5 ${summary.percentage < 75 ? 'bg-destructive/20' : 'bg-primary/20'}`}
                            />
                          </div>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                  {subjectSummaries.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center py-8 text-muted-foreground font-bold italic">
                        No attendance records found
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
};

export default StudentAttendance;
