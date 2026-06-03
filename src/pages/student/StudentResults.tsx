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
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Loader2, TrendingUp, TrendingDown } from 'lucide-react';

interface ExamResult {
  id: string;
  subject: string;
  marks_obtained: number;
  total_marks: number;
  exam_date: string | null;
}

const StudentResults: React.FC = () => {
  const { user } = useAuth();
  const [results, setResults] = useState<ExamResult[]>([]);
  const [loading, setLoading] = useState(true);

  const { toast } = useToast();

  useEffect(() => {
    const fetchResults = async () => {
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

        // Get results
        const { data, error } = await supabase
          .from('exam_results')
          .select('*')
          .eq('student_id', studentData.id)
          .order('exam_date', { ascending: false });

        if (error) throw error;
        setResults(data || []);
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

    fetchResults();
  }, [user?.id]);

  const calculateOverallPercentage = () => {
    if (results.length === 0) return 0;
    const totalObtained = results.reduce((sum, r) => sum + r.marks_obtained, 0);
    const totalMarks = results.reduce((sum, r) => sum + r.total_marks, 0);
    return Math.round((totalObtained / totalMarks) * 100);
  };

  const getGrade = (percentage: number) => {
    if (percentage >= 90) return { grade: 'A+', color: 'bg-success' };
    if (percentage >= 80) return { grade: 'A', color: 'bg-success' };
    if (percentage >= 70) return { grade: 'B+', color: 'bg-primary' };
    if (percentage >= 60) return { grade: 'B', color: 'bg-primary' };
    if (percentage >= 50) return { grade: 'C', color: 'bg-warning' };
    if (percentage >= 40) return { grade: 'D', color: 'bg-warning' };
    return { grade: 'F', color: 'bg-destructive' };
  };

  const overallPercentage = calculateOverallPercentage();
  const overallGrade = getGrade(overallPercentage);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Exam Results</h1>
          <p className="text-muted-foreground">View your examination performance</p>
        </div>

        {/* Summary Cards */}
        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardContent className="pt-6">
              <div className="text-center">
                <p className="text-sm text-muted-foreground">Overall Percentage</p>
                <p className="text-4xl font-bold mt-2">{overallPercentage}%</p>
                <Progress value={overallPercentage} className="mt-4" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-center">
                <p className="text-sm text-muted-foreground">Overall Grade</p>
                <p className={`text-4xl font-bold mt-2 ${overallGrade.color.replace('bg-', 'text-')}`}>
                  {overallGrade.grade}
                </p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-center">
                <p className="text-sm text-muted-foreground">Total Exams</p>
                <p className="text-4xl font-bold mt-2">{results.length}</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Results Table */}
        <Card>
          <CardHeader>
            <CardTitle>Exam Results</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : results.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No exam results found
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Subject</TableHead>
                    <TableHead>Marks</TableHead>
                    <TableHead>Percentage</TableHead>
                    <TableHead>Grade</TableHead>
                    <TableHead>Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {results.map((result) => {
                    const percentage = Math.round((result.marks_obtained / result.total_marks) * 100);
                    const grade = getGrade(percentage);
                    return (
                      <TableRow key={result.id}>
                        <TableCell className="font-medium">{result.subject}</TableCell>
                        <TableCell>
                          {result.marks_obtained} / {result.total_marks}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            {percentage}%
                            {percentage >= 60 ? (
                              <TrendingUp className="h-4 w-4 text-success" />
                            ) : (
                              <TrendingDown className="h-4 w-4 text-destructive" />
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge className={`${grade.color} text-primary-foreground`}>
                            {grade.grade}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {result.exam_date
                            ? new Date(result.exam_date).toLocaleDateString()
                            : '-'}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default StudentResults;
