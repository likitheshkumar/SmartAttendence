import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Download, Calendar, Users } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useDepartments } from '@/hooks/useDepartments';
import * as XLSX from 'xlsx';

interface AttendanceData {
  studentName: string;
  rollNumber: string;
  subjects: { [key: string]: { present: number; total: number; percentage: number } };
  overallPercentage: number;
  overallColor: string;
}

const AttendanceExport: React.FC = () => {
  const [selectedYear, setSelectedYear] = useState<string>('');
  const [selectedDepartment, setSelectedDepartment] = useState<string>('');
  const [selectedSection, setSelectedSection] = useState<string>('');
  const [availableYears, setAvailableYears] = useState<number[]>([]);
  const [availableDepartments, setAvailableDepartments] = useState<string[]>([]);
  const [availableSections, setAvailableSections] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [students, setStudents] = useState<any[]>([]);
  const [attendanceData, setAttendanceData] = useState<AttendanceData[]>([]);
  
  const { data: departments = [] } = useDepartments();

  useEffect(() => {
    fetchStudents();
  }, []);

  useEffect(() => {
    if (students.length > 0) {
      const years = Array.from(new Set(students.map(s => s.year || 1))).sort((a, b) => a - b);
      setAvailableYears(years);
    }
  }, [students]);

  useEffect(() => {
    if (selectedYear && students.length > 0) {
      const yearStudents = students.filter(s => s.year.toString() === selectedYear);
      const depts = Array.from(new Set(yearStudents.map(s => s.department).filter(Boolean)));
      setAvailableDepartments(depts);
      setSelectedDepartment('');
      setSelectedSection('');
    }
  }, [selectedYear, students]);

  useEffect(() => {
    if (selectedYear && selectedDepartment && students.length > 0) {
      const filtered = students.filter(s => 
        s.year.toString() === selectedYear && s.department === selectedDepartment
      );
      const sections = Array.from(new Set(filtered.map(s => s.section)));
      setAvailableSections(sections);
      setSelectedSection('');
    }
  }, [selectedDepartment, selectedYear, students]);

  const fetchStudents = async () => {
    try {
      // Start with basic query that we know works
      const { data, error } = await supabase
        .from('students')
        .select(`
          id,
          roll_number,
          name,
          department,
          departments:department_id(name)
        `)
        .order('roll_number');

      if (error) throw error;
      
      // First, analyze the actual roll number patterns
      const rollPatterns = (data || []).map(s => ({
        roll: s.roll_number,
        length: s.roll_number?.length || 0,
        hasLetters: /[A-Z]/.test(s.roll_number || ''),
        hasNumbers: /\d/.test(s.roll_number || ''),
        firstChar: s.roll_number?.[0] || '',
        lastChar: s.roll_number?.slice(-1) || '',
      }));
      
      console.log('Roll number patterns:', rollPatterns.slice(0, 10));
      
      const transformedData = (data || []).map(student => {
        let year = 1;
        let section = 'A';
        
        if (student.roll_number) {
          const roll = student.roll_number.toUpperCase().trim();
          const currentYear = new Date().getFullYear();
          
          // Simple and reliable extraction
          const yearMatches = roll.match(/\d{4}/); // Find any 4-digit number
          const letterMatches = roll.match(/[A-Z]/g); // Find all letters
          
          if (yearMatches) {
            const yearDigits = parseInt(yearMatches[0]);
            // Convert to current study year (1-4)
            const studyYear = currentYear - yearDigits + 1;
            year = Math.max(1, Math.min(4, studyYear));
          }
          
          if (letterMatches && letterMatches.length > 0) {
            // Use the last letter as section (most common pattern)
            section = letterMatches[letterMatches.length - 1];
          }
          
          // Debug logging
          console.log(`${student.roll_number} → Year: ${year}, Section: ${section}`);
        }
        
        return {
          id: student.id,
          roll_number: student.roll_number,
          name: student.name,
          department: student.departments?.name || student.department || 'Unknown',
          year: year,
          section: section
        };
      });
      
      // Show distribution for debugging
      const yearDistribution = transformedData.reduce((acc, s) => {
        acc[s.year] = (acc[s.year] || 0) + 1;
        return acc;
      }, {} as Record<number, number>);
      
      const sectionDistribution = transformedData.reduce((acc, s) => {
        acc[s.section] = (acc[s.section] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);
      
      console.log('Year distribution:', yearDistribution);
      console.log('Section distribution:', sectionDistribution);
      
      setStudents(transformedData);
    } catch (error) {
      console.error('Error fetching students:', error);
    }
  };

  const fetchAttendanceData = async () => {
    if (!selectedYear || !selectedDepartment || !selectedSection) {
      alert('Please select Year, Department, and Section');
      return;
    }

    setLoading(true);
    try {
      // Get filtered students
      const filteredStudents = students.filter(s => 
        s.year.toString() === selectedYear && 
        s.department === selectedDepartment && 
        s.section === selectedSection
      );

      if (filteredStudents.length === 0) {
        alert('No students found for selected criteria');
        setLoading(false);
        return;
      }

      // Fetch attendance data for these students
      const studentIds = filteredStudents.map(s => s.id);
      
      const { data: attendanceRecords, error: attendanceError } = await supabase
        .from('attendance')
        .select('student_id, subject, status, date')
        .in('student_id', studentIds)
        .order('date');

      if (attendanceError) throw attendanceError;

      // Process attendance data
      const processedData: AttendanceData[] = filteredStudents.map(student => {
        const studentAttendance = attendanceRecords?.filter(a => a.student_id === student.id) || [];
        
        // Group by subject
        const subjectGroups: { [key: string]: { present: number; total: number; percentage: number } } = {};
        const subjectSet = new Set(studentAttendance.map(a => a.subject));
        
        subjectSet.forEach(subject => {
          const subjectAttendance = studentAttendance.filter(a => a.subject === subject);
          const present = subjectAttendance.filter(a => a.status === 'present').length;
          const total = subjectAttendance.length;
          const percentage = total > 0 ? Math.round((present / total) * 100) : 0;
          
          subjectGroups[subject] = { present, total, percentage };
        });

        // Calculate overall percentage
        const totalPresent = studentAttendance.filter(a => a.status === 'present').length;
        const totalClasses = studentAttendance.length;
        const overallPercentage = totalClasses > 0 ? Math.round((totalPresent / totalClasses) * 100) : 0;
        
        // Determine color based on percentage
        let overallColor = '#ef4444'; // Red for < 75
        if (overallPercentage >= 75) {
          overallColor = '#22c55e'; // Green for >= 75
        } else if (overallPercentage >= 60) {
          overallColor = '#f97316'; // Orange for 60-74
        }

        return {
          studentName: student.name,
          rollNumber: student.roll_number,
          subjects: subjectGroups,
          overallPercentage,
          overallColor
        };
      });

      setAttendanceData(processedData);
    } catch (error) {
      console.error('Error fetching attendance data:', error);
      alert('Error fetching attendance data');
    } finally {
      setLoading(false);
    }
  };

  const exportToExcel = () => {
    if (attendanceData.length === 0) {
      alert('No data to export');
      return;
    }

    // Get all unique subjects
    const allSubjects = new Set<string>();
    attendanceData.forEach(student => {
      Object.keys(student.subjects).forEach(subject => allSubjects.add(subject));
    });
    const subjectArray = Array.from(allSubjects);

    // Prepare data for Excel
    const excelData: any[] = [];
    
    // Header row
    const header = ['Name', 'Roll Number', ...subjectArray.map(s => `${s} (%)`), 'Overall (%)'];
    excelData.push(header);

    // Data rows
    attendanceData.forEach(student => {
      const row = [
        student.studentName,
        student.rollNumber,
        ...subjectArray.map(subject => {
          const subjectData = student.subjects[subject];
          return subjectData ? subjectData.percentage : 0;
        }),
        student.overallPercentage
      ];
      excelData.push(row);
    });

    // Create workbook
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet(excelData);

    // Set column widths
    const colWidths = [
      { wch: 20 }, // Name
      { wch: 15 }, // Roll Number
      ...subjectArray.map(() => ({ wch: 12 })), // Subjects
      { wch: 12 }  // Overall
    ];
    ws['!cols'] = colWidths;

    // Apply conditional formatting for overall percentage column
    const overallColIndex = 2 + subjectArray.length; // Name + Roll + subjects
    for (let i = 1; i <= attendanceData.length; i++) {
      const cellRef = XLSX.utils.encode_cell({ r: i, c: overallColIndex });
      if (!ws[cellRef]) continue;
      
      const percentage = attendanceData[i - 1].overallPercentage;
      if (percentage >= 75) {
        ws[cellRef].s = { fill: { fgColor: { rgb: 'FF22C55E' } } }; // Green
      } else if (percentage >= 60) {
        ws[cellRef].s = { fill: { fgColor: { rgb: 'FFF97316' } } }; // Orange
      } else {
        ws[cellRef].s = { fill: { fgColor: { rgb: 'FFEF4444' } } }; // Red
      }
    }

    XLSX.utils.book_append_sheet(wb, ws, 'Attendance Report');

    // Generate filename
    const filename = `Attendance_Report_${selectedYear}_${selectedDepartment}_${selectedSection}_${new Date().toISOString().split('T')[0]}.xlsx`;

    // Download file
    XLSX.writeFile(wb, filename);
  };

  return (
    <Card className="w-full max-w-4xl mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Download className="h-5 w-5" />
          Export Attendance Data
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Filters */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-2">
            <Label>Year</Label>
            <Select value={selectedYear} onValueChange={setSelectedYear}>
              <SelectTrigger>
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
            <Label>Department</Label>
            <Select value={selectedDepartment} onValueChange={setSelectedDepartment} disabled={!selectedYear}>
              <SelectTrigger>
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
            <Label>Section</Label>
            <Select value={selectedSection} onValueChange={setSelectedSection} disabled={!selectedDepartment}>
              <SelectTrigger>
                <SelectValue placeholder={selectedDepartment ? "Select Section" : "Select Department First"} />
              </SelectTrigger>
              <SelectContent>
                {availableSections.map(section => (
                  <SelectItem key={section} value={section}>Section {section}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-4">
          <Button 
            onClick={fetchAttendanceData} 
            disabled={loading || !selectedYear || !selectedDepartment || !selectedSection}
            className="flex items-center gap-2"
          >
            <Calendar className="h-4 w-4" />
            {loading ? 'Loading...' : 'Fetch Attendance Data'}
          </Button>

          <Button 
            onClick={exportToExcel} 
            disabled={attendanceData.length === 0}
            variant="outline"
            className="flex items-center gap-2"
          >
            <Download className="h-4 w-4" />
            Export to Excel
          </Button>
        </div>

        {/* Preview */}
        {attendanceData.length > 0 && (
          <div className="mt-6">
            <h3 className="text-lg font-semibold mb-4">Preview ({attendanceData.length} students)</h3>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse border border-gray-300">
                <thead>
                  <tr className="bg-gray-50">
                    <th className="border border-gray-300 px-4 py-2 text-left">Name</th>
                    <th className="border border-gray-300 px-4 py-2 text-left">Roll Number</th>
                    {Object.keys(attendanceData[0].subjects).map(subject => (
                      <th key={subject} className="border border-gray-300 px-4 py-2 text-center">
                        {subject} (%)
                      </th>
                    ))}
                    <th className="border border-gray-300 px-4 py-2 text-center">Overall (%)</th>
                  </tr>
                </thead>
                <tbody>
                  {attendanceData.slice(0, 5).map((student, index) => (
                    <tr key={index}>
                      <td className="border border-gray-300 px-4 py-2">{student.studentName}</td>
                      <td className="border border-gray-300 px-4 py-2">{student.rollNumber}</td>
                      {Object.keys(attendanceData[0].subjects).map(subject => (
                        <td key={subject} className="border border-gray-300 px-4 py-2 text-center">
                          {student.subjects[subject]?.percentage || 0}%
                        </td>
                      ))}
                      <td 
                        className="border border-gray-300 px-4 py-2 text-center font-semibold"
                        style={{ color: student.overallColor }}
                      >
                        {student.overallPercentage}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {attendanceData.length > 5 && (
                <p className="text-sm text-gray-600 mt-2">
                  Showing first 5 of {attendanceData.length} students. Export to see all.
                </p>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default AttendanceExport;
