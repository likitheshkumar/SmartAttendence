import React, { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Loader2, Clock, Calendar } from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';

interface TimetableEntry {
  id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  subject: string;
  room: string | null;
}

const daysOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const shortDays = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

const timeSlots = [
  '09:00:00',
  '10:00:00',
  '11:00:00',
  '12:00:00',
  '13:00:00',
  '14:00:00',
  '15:00:00',
  '16:00:00'
];

const timeLabels = [
  '09:00 AM',
  '10:00 AM',
  '11:00 AM',
  '12:00 PM',
  '01:00 PM',
  '02:00 PM',
  '03:00 PM',
  '04:00 PM'
];

const StudentTimetable: React.FC = () => {
  const [timetable, setTimetable] = useState<TimetableEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const { toast } = useToast();

  useEffect(() => {
    const fetchTimetable = async () => {
      try {
        const { data, error } = await supabase
          .from('timetable')
          .select('*')
          .order('day_of_week')
          .order('start_time');

        if (error) throw error;
        setTimetable(data || []);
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

    fetchTimetable();
  }, []);

  const today = new Date().getDay();

  const getEntry = (dayIndex: number, timeStr: string) => {
    return timetable.find(t => t.day_of_week === dayIndex && t.start_time === timeStr);
  };

  const renderScheduleCells = (dayIndex: number) => {
    const cells = [];
    for (let i = 0; i < timeSlots.length; i++) {
      const time = timeSlots[i];

      // Lunch break handling
      if (time === '12:00:00') {
        cells.push(
          <TableCell key={`${dayIndex}-lunch`} className="text-center bg-muted/25 text-xs tracking-[0.25em] font-black text-muted-foreground uppercase py-4 border-r-2 border-foreground/40">
            LUNCH
          </TableCell>
        );
        continue;
      }

      const entry = getEntry(dayIndex, time);
      if (!entry) {
        cells.push(
          <TableCell key={`${dayIndex}-${time}`} className="p-2 border-r-2 border-foreground/40 last:border-r-0">
            <div className="h-full flex items-center justify-center opacity-30">
              <span className="text-muted-foreground font-bold">—</span>
            </div>
          </TableCell>
        );
        continue;
      }

      // Logic to merge continuous cells of the same subject/room
      let colSpan = 1;
      let j = i + 1;
      while (j < timeSlots.length) {
        if (timeSlots[j] === '12:00:00') break; // Never merge across lunch
        const nextEntry = getEntry(dayIndex, timeSlots[j]);
        if (nextEntry && nextEntry.subject === entry.subject && nextEntry.room === entry.room) {
          colSpan++;
          j++;
        } else {
          break;
        }
      }

      cells.push(
        <TableCell key={`${dayIndex}-${time}`} colSpan={colSpan} className="p-2 border-r-2 border-foreground/40 last:border-r-0">
          <div className="flex flex-col items-center justify-center text-center p-4 rounded-xl bg-background border-2 border-foreground/30 shadow-md hover:shadow-xl hover:border-primary transition-all group h-full min-h-[70px]">
            <span className="font-black text-sm text-primary group-hover:scale-110 transition-transform uppercase leading-tight tracking-tight">
              {entry.subject}
            </span>
            <span className="text-xs text-muted-foreground mt-2 font-bold tracking-wider opacity-90">
              {entry.room}
            </span>
          </div>
        </TableCell>
      );

      i = j - 1; // Advance past the merged slots
    }
    return cells;
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-4xl font-black tracking-tighter text-foreground uppercase">Class Timetable</h1>
            <p className="text-muted-foreground font-bold text-lg">Weekly Academic Dashboard</p>
          </div>
          <div className="flex items-center gap-2 bg-primary text-primary-foreground px-6 py-3 rounded-full text-base font-black border-4 border-primary/20 shadow-lg shadow-primary/20">
            <Calendar className="h-5 w-5" />
            {daysOfWeek[today].toUpperCase()}, {new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'long' }).toUpperCase()}
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-24">
            <Loader2 className="h-16 w-16 animate-spin text-primary" />
          </div>
        ) : (
          <Card className="border-none shadow-[0_32px_64px_-12px_rgba(0,0,0,0.2)] bg-card/40 backdrop-blur-xl overflow-hidden ring-2 ring-foreground/50">
            <CardHeader className="bg-primary/10 pb-8 border-b-4 border-foreground/40">
              <CardTitle className="flex items-center gap-3 text-2xl font-black uppercase tracking-tighter text-primary">
                <Clock className="h-7 w-7" />
                University Weekly Schedule
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table className="border-collapse">
                  <TableHeader>
                    <TableRow className="bg-muted/60 hover:bg-muted/60 border-b-4 border-foreground/40">
                      <TableHead className="w-[120px] font-black text-center border-r-2 border-foreground/40 uppercase text-xs tracking-widest text-muted-foreground py-6">DAY</TableHead>
                      {timeLabels.map((label, index) => (
                        <TableHead key={index} className={`text-center font-black min-w-[160px] text-primary tracking-tighter text-base border-r-2 border-foreground/40 last:border-r-0 ${index === 3 ? 'bg-muted/40' : ''}`}>
                          {label}
                        </TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {[1, 2, 3, 4, 5, 6].map((dayIndex) => (
                      <TableRow key={dayIndex} className={`${dayIndex === today ? "bg-primary/10 shadow-inner" : ""} transition-colors border-b-2 border-foreground/40 last:border-b-0`}>
                        <TableCell className={`font-black text-lg text-center border-r-2 border-foreground/40 ${dayIndex === today ? "text-primary flex items-center justify-center gap-2" : "text-muted-foreground"}`}>
                          {shortDays[dayIndex]}
                          {dayIndex === today && <div className="h-3 w-3 rounded-full bg-primary animate-ping" />}
                        </TableCell>
                        {renderScheduleCells(dayIndex)}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
};

export default StudentTimetable;
