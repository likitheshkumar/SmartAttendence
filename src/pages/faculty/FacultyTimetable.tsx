import React from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useAuth } from '@/contexts/AuthContext';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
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
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { Plus, Edit, Trash2, Clock } from 'lucide-react';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const FacultyTimetable: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isDialogOpen, setIsDialogOpen] = React.useState(false);
  const [editingEntry, setEditingEntry] = React.useState<any>(null);
  
  // Form state
  const [dayOfWeek, setDayOfWeek] = React.useState<number>(1);
  const [startTime, setStartTime] = React.useState('09:00');
  const [endTime, setEndTime] = React.useState('10:00');
  const [subject, setSubject] = React.useState('');
  const [room, setRoom] = React.useState('');

  // Fetch faculty record
  const { data: faculty } = useQuery({
    queryKey: ['faculty-profile', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('faculty')
        .select('id, name, department')
        .eq('user_id', user?.id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!user?.id,
  });

  // Fetch timetable entries
  const { data: timetable = [], isLoading, refetch } = useQuery({
    queryKey: ['faculty-timetable', faculty?.department],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('timetable')
        .select('*')
        .eq('department', faculty?.department || '')
        .order('day_of_week')
        .order('start_time');
      if (error) throw error;
      return data || [];
    },
    enabled: !!faculty?.department,
  });

  const resetForm = () => {
    setDayOfWeek(1);
    setStartTime('09:00');
    setEndTime('10:00');
    setSubject('');
    setRoom('');
    setEditingEntry(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      const entryData = {
        day_of_week: dayOfWeek,
        start_time: startTime,
        end_time: endTime,
        subject,
        room,
        department: faculty?.department,
      };

      if (editingEntry) {
        const { error } = await supabase
          .from('timetable')
          .update(entryData)
          .eq('id', editingEntry.id);
        if (error) throw error;
        toast({ title: 'Success', description: 'Timetable entry updated' });
      } else {
        const { error } = await supabase
          .from('timetable')
          .insert(entryData);
        if (error) throw error;
        toast({ title: 'Success', description: 'Timetable entry added' });
      }

      setIsDialogOpen(false);
      resetForm();
      refetch();
    } catch (error: any) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    }
  };

  const handleEdit = (entry: any) => {
    setEditingEntry(entry);
    setDayOfWeek(entry.day_of_week);
    setStartTime(entry.start_time);
    setEndTime(entry.end_time);
    setSubject(entry.subject);
    setRoom(entry.room || '');
    setIsDialogOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this entry?')) return;
    
    try {
      const { error } = await supabase.from('timetable').delete().eq('id', id);
      if (error) throw error;
      toast({ title: 'Deleted', description: 'Timetable entry removed' });
      refetch();
    } catch (error: any) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    }
  };

  // Group by day
  const groupedTimetable = React.useMemo(() => {
    const grouped: Record<number, any[]> = {};
    timetable.forEach((entry) => {
      if (!grouped[entry.day_of_week]) {
        grouped[entry.day_of_week] = [];
      }
      grouped[entry.day_of_week].push(entry);
    });
    return grouped;
  }, [timetable]);

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="space-y-4">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-64" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">My Timetable</h1>
            <p className="text-muted-foreground">
              Manage your class schedule {faculty?.department && `- ${faculty.department} Department`}
            </p>
          </div>
          
          <Dialog open={isDialogOpen} onOpenChange={(open) => { setIsDialogOpen(open); if (!open) resetForm(); }}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Add Entry
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{editingEntry ? 'Edit Entry' : 'Add Timetable Entry'}</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label>Day</Label>
                  <Select value={String(dayOfWeek)} onValueChange={(v) => setDayOfWeek(Number(v))}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {DAYS.map((day, index) => (
                        <SelectItem key={index} value={String(index)}>{day}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Start Time</Label>
                    <Input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} required />
                  </div>
                  <div className="space-y-2">
                    <Label>End Time</Label>
                    <Input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} required />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Subject</Label>
                  <Input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="e.g., Mathematics" required />
                </div>

                <div className="space-y-2">
                  <Label>Room (Optional)</Label>
                  <Input value={room} onChange={(e) => setRoom(e.target.value)} placeholder="e.g., Room 101" />
                </div>

                <Button type="submit" className="w-full">
                  {editingEntry ? 'Update Entry' : 'Add Entry'}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Weekly View */}
        <div className="grid gap-4">
          {DAYS.slice(1, 7).concat(DAYS[0]).map((day, displayIndex) => {
            const actualIndex = displayIndex < 6 ? displayIndex + 1 : 0;
            const entries = groupedTimetable[actualIndex] || [];
            
            return (
              <Card key={day}>
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Clock className="h-4 w-4" />
                    {day}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {entries.length > 0 ? (
                    <div className="space-y-2">
                      {entries.map((entry) => (
                        <div key={entry.id} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                          <div className="flex items-center gap-4">
                            <Badge variant="outline">
                              {entry.start_time} - {entry.end_time}
                            </Badge>
                            <span className="font-medium">{entry.subject}</span>
                            {entry.room && (
                              <span className="text-sm text-muted-foreground">({entry.room})</span>
                            )}
                          </div>
                          <div className="flex gap-2">
                            <Button variant="ghost" size="icon" onClick={() => handleEdit(entry)}>
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="icon" onClick={() => handleDelete(entry.id)}>
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">No classes scheduled</p>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default FacultyTimetable;
