import React, { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Loader2, Calendar, CheckCircle, Clock, AlertCircle } from 'lucide-react';

interface Task {
  id: string;
  task_id: string;
  status: string;
  task: {
    title: string;
    description: string | null;
    due_date: string | null;
  };
}

const StudentTasks: React.FC = () => {
  const { user } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  const { toast } = useToast();

  useEffect(() => {
    const fetchTasks = async () => {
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

        // Get tasks
        const { data, error } = await supabase
          .from('student_tasks')
          .select(`
            id,
            task_id,
            status,
            task:tasks(title, description, due_date)
          `)
          .eq('student_id', studentData.id)
          .order('created_at', { ascending: false });

        if (error) throw error;
        setTasks((data as any) || []);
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

    fetchTasks();
  }, [user?.id]);

  const updateTaskStatus = async (taskId: string, newStatus: string) => {
    try {
      const { error } = await supabase
        .from('student_tasks')
        .update({ status: newStatus })
        .eq('id', taskId);

      if (error) throw error;

      setTasks(tasks.map((t) =>
        t.id === taskId ? { ...t, status: newStatus } : t
      ));

      toast({
        title: "Success",
        description: "Task status updated",
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return <Badge className="bg-success text-success-foreground"><CheckCircle className="h-3 w-3 mr-1" />Completed</Badge>;
      case 'in_progress':
        return <Badge className="bg-warning text-warning-foreground"><Clock className="h-3 w-3 mr-1" />In Progress</Badge>;
      default:
        return <Badge variant="secondary"><AlertCircle className="h-3 w-3 mr-1" />Pending</Badge>;
    }
  };

  const isOverdue = (dueDate: string | null) => {
    if (!dueDate) return false;
    return new Date(dueDate) < new Date();
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">My Tasks</h1>
          <p className="text-muted-foreground">View and manage your assigned tasks</p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : tasks.length === 0 ? (
          <Card>
            <CardContent className="text-center py-8 text-muted-foreground">
              No tasks assigned yet
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4">
            {tasks.map((task) => (
              <Card key={task.id} className="animate-slide-up">
                <CardContent className="p-6">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <h3 className="font-semibold text-lg">{task.task.title}</h3>
                        {getStatusBadge(task.status)}
                      </div>
                      {task.task.description && (
                        <p className="text-muted-foreground mb-3">{task.task.description}</p>
                      )}
                      {task.task.due_date && (
                        <div className={`flex items-center gap-1 text-sm ${isOverdue(task.task.due_date) && task.status !== 'completed' ? 'text-destructive' : 'text-muted-foreground'}`}>
                          <Calendar className="h-4 w-4" />
                          Due: {new Date(task.task.due_date).toLocaleDateString()}
                          {isOverdue(task.task.due_date) && task.status !== 'completed' && (
                            <span className="text-destructive ml-2">(Overdue)</span>
                          )}
                        </div>
                      )}
                    </div>
                    <div className="flex gap-2">
                      {task.status === 'pending' && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => updateTaskStatus(task.id, 'in_progress')}
                        >
                          Start
                        </Button>
                      )}
                      {task.status === 'in_progress' && (
                        <Button
                          size="sm"
                          className="bg-success text-success-foreground hover:bg-success/90"
                          onClick={() => updateTaskStatus(task.id, 'completed')}
                        >
                          Complete
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default StudentTasks;
