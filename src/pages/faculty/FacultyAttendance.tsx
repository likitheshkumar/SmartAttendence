import React, { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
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
import { Check, X, Clock, Loader2, Save, Users, Zap, Edit } from 'lucide-react';
import { StatCard } from '@/components/ui/stat-card';
import { 
  processStudentData, 
  getUniqueYears, 
  getDepartmentsForYear, 
  getSectionsForYearDepartment,
  filterStudents,
  ProcessedStudent 
} from '@/lib/studentDataUtils';

interface Student {
  id: string;
  roll_number: string;
  name: string;
  department: string | null;
  year: number;
  section: string;
  status: 'Active' | 'Inactive';
}

interface AttendanceRecord {
  student_id: string;
  status: 'present' | 'absent' | 'late';
}

type AttendanceMode = 'individual' | 'all-present' | 'all-absent' | 'roll-number';

const FacultyAttendance: React.FC = () => {
  const { user } = useAuth();
  const [students, setStudents] = useState<ProcessedStudent[]>([]);
  const [attendance, setAttendance] = useState<Record<string, 'present' | 'absent' | 'late'>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [subject, setSubject] = useState('');
  const [facultyId, setFacultyId] = useState<string | null>(null);
  const [scheduledSubjects, setScheduledSubjects] = useState<string[]>([]);
  
  // New hierarchical selection states
  const [selectedYear, setSelectedYear] = useState<string>('');
  const [selectedDepartment, setSelectedDepartment] = useState<string>('');
  const [selectedSection, setSelectedSection] = useState<string>('');
  const [selectedPeriod, setSelectedPeriod] = useState<string>('1');
  
  // Available options for cascading filters
  const [availableYears, setAvailableYears] = useState<number[]>([]);
  const [availableDepartments, setAvailableDepartments] = useState<string[]>([]);
  const [availableSections, setAvailableSections] = useState<string[]>([]);
  
  // Smart attendance states
  const [attendanceMode, setAttendanceMode] = useState<AttendanceMode>('individual');
  const [rollNumberInput, setRollNumberInput] = useState<string>('');
  const [defaultStatus, setDefaultStatus] = useState<'present' | 'absent'>('present');

  const { toast } = useToast();

  const fetchData = async () => {
    if (!user?.id) return;

    try {
      // Get faculty ID
      const { data: facultyData } = await supabase
        .from('faculty')
        .select('id')
        .eq('user_id', user.id)
        .single();

      if (facultyData) {
        setFacultyId(facultyData.id);
      }

      // Get students with department join
      const { data: studentsData, error } = await supabase
        .from('students')
        .select(`
          id,
          roll_number,
          name,
          email,
          semester,
          department,
          departments:department_id(name)
        `)
        .order('roll_number');

      if (error) throw error;
      
      // Use unified data processing
      const processedStudents = processStudentData(studentsData || []);
      setStudents(processedStudents);

      // Extract available options using unified functions
      const years = getUniqueYears(processedStudents);
      setAvailableYears(years);
      
      // Initialize attendance based on mode
      const initialAttendance: Record<string, 'present' | 'absent' | 'late'> = {};
      processedStudents.forEach((s) => {
        initialAttendance[s.id] = attendanceMode === 'all-absent' ? 'absent' : 'present';
      });
      setAttendance(initialAttendance);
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

  useEffect(() => {
    fetchData();
  }, [user?.id]);

  // Update available departments when year changes
  useEffect(() => {
    if (selectedYear && students.length > 0) {
      const year = parseInt(selectedYear);
      const depts = getDepartmentsForYear(students, year);
      setAvailableDepartments(depts);
      setSelectedDepartment(''); // Reset department when year changes
      setSelectedSection(''); // Reset section when year changes
    }
  }, [selectedYear, students]);

  // Update available sections when department changes
  useEffect(() => {
    if (selectedYear && selectedDepartment && students.length > 0) {
      const year = parseInt(selectedYear);
      const sections = getSectionsForYearDepartment(students, year, selectedDepartment);
      setAvailableSections(sections);
      setSelectedSection(''); // Reset section when department changes
    }
  }, [selectedDepartment, selectedYear, students]);

  useEffect(() => {
    const fetchScheduledSubjects = async () => {
      if (!date) return;

      const selectedDate = new Date(date);
      const dayOfWeek = selectedDate.getDay();

      try {
        const { data, error } = await supabase
          .from('timetable')
          .select('subject')
          .eq('day_of_week', dayOfWeek);

        if (error) throw error;

        if (data) {
          const uniqueSubjects = Array.from(new Set(data.map(d => d.subject)));
          setScheduledSubjects(uniqueSubjects);

          if (uniqueSubjects.length > 0 && (!subject || !uniqueSubjects.includes(subject))) {
            setSubject(uniqueSubjects[0]);
          } else if (uniqueSubjects.length === 0) {
            setSubject('');
          }
        }
      } catch (error: any) {
        console.error("Error fetching subjects:", error);
      }
    };

    fetchScheduledSubjects();
  }, [date]);

  const handleSaveAttendance = async () => {
    if (!subject.trim()) {
      toast({
        title: "Error",
        description: "Please enter a subject",
        variant: "destructive",
      });
      return;
    }

    setSaving(true);
    try {
      const records = Object.entries(attendance).map(([studentId, status]) => ({
        student_id: studentId,
        date,
        status,
        subject,
        marked_by: facultyId,
      }));

      const { error } = await supabase.from('attendance').insert(records);

      if (error) throw error;

      // Calculate and display absentees count
      const filteredStudents = getFilteredStudents();
      const filteredStudentIds = new Set(filteredStudents.map(s => s.id));
      const absentCount = Object.entries(attendance).filter(([studentId, status]) => 
        status === 'absent' && filteredStudentIds.has(studentId)
      ).length;

      toast({
        title: "Success",
        description: `Attendance saved successfully. ${absentCount} student(s) marked absent.`,
        variant: "default",
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  // Smart attendance functions
  const handleMarkAllPresent = () => {
    const filteredStudents = getFilteredStudents();
    const newAttendance: Record<string, 'present' | 'absent' | 'late'> = {};
    filteredStudents.forEach(student => {
      newAttendance[student.id] = 'present';
    });
    setAttendance(newAttendance);
    setAttendanceMode('individual');
  };

  const handleMarkAllAbsent = () => {
    const filteredStudents = getFilteredStudents();
    const newAttendance: Record<string, 'present' | 'absent' | 'late'> = {};
    filteredStudents.forEach(student => {
      newAttendance[student.id] = 'absent';
    });
    setAttendance(newAttendance);
    setAttendanceMode('individual');
  };

  const handleRollNumberInput = () => {
    const filteredStudents = getFilteredStudents();
    const rollNumbers = rollNumberInput.split(',').map(r => r.trim()).filter(r => r);
    const newAttendance: Record<string, 'present' | 'absent' | 'late'> = {};
    
    filteredStudents.forEach(student => {
      if (defaultStatus === 'present') {
        // Default present, mark specified as absent
        newAttendance[student.id] = rollNumbers.includes(student.roll_number) ? 'absent' : 'present';
      } else {
        // Default absent, mark specified as present
        newAttendance[student.id] = rollNumbers.includes(student.roll_number) ? 'present' : 'absent';
      }
    });
    
    setAttendance(newAttendance);
    setRollNumberInput('');
  };

  // Get filtered students based on cascading selections
  const getFilteredStudents = () => {
    return filterStudents(students, selectedYear, selectedDepartment, selectedSection);
  };

  const getAttendanceCounts = () => {
    const filteredStudents = getFilteredStudents();
    const filteredStudentIds = new Set(filteredStudents.map(s => s.id));
    
    const present = Object.entries(attendance).filter(([studentId, status]) => 
      status === 'present' && filteredStudentIds.has(studentId)
    ).length;
    const absent = Object.entries(attendance).filter(([studentId, status]) => 
      status === 'absent' && filteredStudentIds.has(studentId)
    ).length;
    const late = Object.entries(attendance).filter(([studentId, status]) => 
      status === 'late' && filteredStudentIds.has(studentId)
    ).length;
    const total = filteredStudents.length;
    
    return { present, absent, late, total };
  };

  const getStatusButton = (studentId: string, status: 'present' | 'absent' | 'late') => {
    const currentStatus = attendance[studentId];
    const isActive = currentStatus === status;

    const styles = {
      present: isActive ? 'bg-success text-success-foreground' : 'hover:bg-success/20',
      absent: isActive ? 'bg-destructive text-destructive-foreground' : 'hover:bg-destructive/20',
      late: isActive ? 'bg-warning text-warning-foreground' : 'hover:bg-warning/20',
    };

    const icons = {
      present: <Check className="h-4 w-4" />,
      absent: <X className="h-4 w-4" />,
      late: <Clock className="h-4 w-4" />,
    };

    return (
      <Button
        type="button"
        variant="outline"
        size="sm"
        className={styles[status]}
        onClick={() => setAttendance({ ...attendance, [studentId]: status })}
      >
        {icons[status]}
      </Button>
    );
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Mark Attendance</h1>
          <p className="text-muted-foreground">Record student attendance with smart selection options</p>
        </div>

        {/* Attendance Summary */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="Total Students"
            value={getAttendanceCounts().total}
            icon={Users}
            variant="student"
            description="Students in selected class"
          />
          <StatCard
            title="Present"
            value={getAttendanceCounts().present}
            icon={Check}
            variant="success"
            description="Marked present"
          />
          <StatCard
            title="Absent"
            value={getAttendanceCounts().absent}
            icon={X}
            variant="admin"
            description="Marked absent"
          />
          <StatCard
            title="Late"
            value={getAttendanceCounts().late}
            icon={Clock}
            variant="warning"
            description="Marked late"
          />
        </div>

        <Card>
          <CardHeader>
            <div className="space-y-4">
              {/* Basic Selection */}
              <div className="flex flex-wrap items-end gap-4">
                <div className="space-y-2">
                  <Label>Date</Label>
                  <Input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-40"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Period</Label>
                  <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
                    <SelectTrigger className="w-24">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">Period 1</SelectItem>
                      <SelectItem value="2">Period 2</SelectItem>
                      <SelectItem value="3">Period 3</SelectItem>
                      <SelectItem value="4">Period 4</SelectItem>
                      <SelectItem value="5">Period 5</SelectItem>
                      <SelectItem value="6">Period 6</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2 flex-1 min-w-[200px]">
                  <Label>Subject</Label>
                  {scheduledSubjects.length > 0 ? (
                    <Select value={subject} onValueChange={setSubject}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select Subject" />
                      </SelectTrigger>
                      <SelectContent>
                        {scheduledSubjects.map((sub) => (
                          <SelectItem key={sub} value={sub}>{sub}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    <div className="text-sm text-yellow-600 font-medium py-2 px-3 bg-yellow-50 rounded border border-yellow-200">
                      No classes scheduled for this day
                    </div>
                  )}
                </div>
              </div>

              {/* Hierarchical Selection */}
              <div className="flex flex-wrap gap-4 p-4 bg-gray-50 rounded-lg w-full">
                <div className="space-y-2">
                  <Label>Step 1: Select Year</Label>
                  <Select value={selectedYear} onValueChange={(value) => setSelectedYear(value)}>
                    <SelectTrigger className="w-32">
                      <SelectValue placeholder="Select Year" />
                    </SelectTrigger>
                    <SelectContent>
                      {availableYears.map(year => (
                        <SelectItem key={year} value={year.toString()}>{year}st Year</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="space-y-2">
                  <Label>Step 2: Select Department</Label>
                  <Select 
                    value={selectedDepartment} 
                    onValueChange={(value) => setSelectedDepartment(value)}
                    disabled={!selectedYear}
                  >
                    <SelectTrigger className="w-40">
                      <SelectValue placeholder={selectedYear ? "Select Department" : "Select Year First"} />
                    </SelectTrigger>
                    <SelectContent>
                      {availableDepartments.map(dept => (
                        <SelectItem key={dept} value={dept}>{dept}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="space-y-2">
                  <Label>Step 3: Select Section</Label>
                  <Select 
                    value={selectedSection} 
                    onValueChange={(value) => setSelectedSection(value)}
                    disabled={!selectedDepartment}
                  >
                    <SelectTrigger className="w-32">
                      <SelectValue placeholder={selectedDepartment ? "Select Section" : "Select Department First"} />
                    </SelectTrigger>
                    <SelectContent>
                      {availableSections.map(section => (
                        <SelectItem key={section} value={section}>Section {section}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                {(selectedYear || selectedDepartment || selectedSection) && (
                  <Button
                    variant="outline"
                    onClick={() => {
                      setSelectedYear('');
                      setSelectedDepartment('');
                      setSelectedSection('');
                    }}
                    className="mt-6"
                  >
                    Clear Filters
                  </Button>
                )}
              </div>

              {/* Smart Attendance Options */}
              <div className="space-y-3">
                <Label className="text-base font-semibold">Quick Actions</Label>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    onClick={handleMarkAllPresent}
                    className="border-green-500 text-green-600 hover:bg-green-50"
                  >
                    <Users className="h-4 w-4 mr-2" />
                    Mark All Present
                  </Button>
                  <Button
                    variant="outline"
                    onClick={handleMarkAllAbsent}
                    className="border-red-500 text-red-600 hover:bg-red-50"
                  >
                    <X className="h-4 w-4 mr-2" />
                    Mark All Absent
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => setAttendanceMode('roll-number')}
                    className={`border-purple-500 text-purple-600 hover:bg-purple-50 ${
                      attendanceMode === 'roll-number' ? 'bg-purple-50' : ''
                    }`}
                  >
                    <Edit className="h-4 w-4 mr-2" />
                    Roll Number Mode
                  </Button>
                </div>

                {/* Roll Number Input */}
                {attendanceMode === 'roll-number' && (
                  <div className="flex flex-wrap gap-4 p-4 bg-purple-50 rounded-lg border border-purple-200">
                    <div className="space-y-2">
                      <Label>Default Status</Label>
                      <Select value={defaultStatus} onValueChange={(val: 'present' | 'absent') => setDefaultStatus(val)}>
                        <SelectTrigger className="w-32">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="present">All Present</SelectItem>
                          <SelectItem value="absent">All Absent</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2 flex-1 min-w-[300px]">
                      <Label>
                        {defaultStatus === 'present' ? 'Absent Roll Numbers' : 'Present Roll Numbers'}
                        <span className="text-xs text-muted-foreground ml-2">
                          (comma-separated)
                        </span>
                      </Label>
                      <Input
                        value={rollNumberInput}
                        onChange={(e) => setRollNumberInput(e.target.value)}
                        placeholder={defaultStatus === 'present' ? "e.g., CS2021001, CS2021005" : "e.g., CS2021002, CS2021003"}
                        className="font-mono"
                      />
                    </div>
                    <Button
                      onClick={handleRollNumberInput}
                      className="bg-purple-600 hover:bg-purple-700"
                    >
                      <Zap className="h-4 w-4 mr-2" />
                      Apply
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : getFilteredStudents().length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No students found for selected criteria
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Roll Number</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Department</TableHead>
                    <TableHead className="text-center">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {getFilteredStudents().map((student) => (
                    <TableRow key={student.id}>
                      <TableCell className="font-medium">{student.roll_number}</TableCell>
                      <TableCell>{student.name}</TableCell>
                      <TableCell>{student.department || '-'}</TableCell>
                      <TableCell>
                        <div className="flex items-center justify-center gap-2">
                          {getStatusButton(student.id, 'present')}
                          {getStatusButton(student.id, 'late')}
                          {getStatusButton(student.id, 'absent')}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Submit Attendance Button */}
        {getFilteredStudents().length > 0 && (
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-semibold">Submit Attendance</h3>
                  <p className="text-sm text-muted-foreground">
                    Save attendance for {getAttendanceCounts().total} students
                  </p>
                </div>
                <Button
                  onClick={handleSaveAttendance}
                  disabled={saving || !subject.trim()}
                  className="bg-blue-600 hover:bg-blue-700 px-8"
                  size="lg"
                >
                  {saving ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4 mr-2" />
                      Submit Attendance
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
};

export default FacultyAttendance;
