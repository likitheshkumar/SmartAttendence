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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Search, Loader2, Users, Calendar, Mail, Phone, User, GraduationCap, MapPin, Clock, Award } from 'lucide-react';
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
  email: string | null;
  phone: string | null;
  gender: string | null;
  department: string | null;
  semester: number | null;
  year?: number;
  section?: string;
  status?: 'Active' | 'Inactive';
  address: string | null;
  date_of_birth: string | null;
  admission_date: string | null;
  guardian_name: string | null;
  guardian_phone: string | null;
  created_at?: string;
  updated_at?: string;
  user_id?: string;
  department_id?: string;
}

interface HierarchyGroup {
  year: number;
  departments: {
    name: string;
    sections: {
      name: string;
      students: Student[];
      count: number;
    }[];
    totalStudents: number;
  }[];
  totalStudents: number;
}

// Helper function to create hierarchy data
const createHierarchyData = (students: Student[]): HierarchyGroup[] => {
  const yearMap = new Map<number, Map<string, Map<string, Student[]>>>();
  
  // Group students by year -> department -> section
  students.forEach(student => {
    if (!yearMap.has(student.year)) {
      yearMap.set(student.year, new Map());
    }
    
    const deptMap = yearMap.get(student.year)!;
    const deptName = student.department || 'Unknown';
    
    if (!deptMap.has(deptName)) {
      deptMap.set(deptName, new Map());
    }
    
    const sectionMap = deptMap.get(deptName)!;
    const sectionName = student.section;
    
    if (!sectionMap.has(sectionName)) {
      sectionMap.set(sectionName, []);
    }
    
    sectionMap.get(sectionName)!.push(student);
  });
  
  // Convert to hierarchy structure
  const hierarchy: HierarchyGroup[] = [];
  
  yearMap.forEach((deptMap, year) => {
    const departments: HierarchyGroup['departments'] = [];
    let totalStudents = 0;
    
    deptMap.forEach((sectionMap, deptName) => {
      const sections: HierarchyGroup['departments'][0]['sections'] = [];
      let deptTotal = 0;
      
      sectionMap.forEach((studentList, sectionName) => {
        sections.push({
          name: sectionName,
          students: studentList,
          count: studentList.length
        });
        deptTotal += studentList.length;
      });
      
      departments.push({
        name: deptName,
        sections: sections,
        totalStudents: deptTotal
      });
      
      totalStudents += deptTotal;
    });
    
    hierarchy.push({
      year,
      departments,
      totalStudents
    });
  });
  
  return hierarchy.sort((a, b) => a.year - b.year);
};

// Helper function to update filtered students based on cascading selections
const updateFilteredStudents = (
  allStudents: Student[], 
  year: string, 
  department: string, 
  section: string
): Student[] => {
  return allStudents.filter(student => {
    const yearMatch = !year || student.year.toString() === year;
    const deptMatch = !department || student.department === department;
    const sectionMatch = !section || student.section === section;
    return yearMatch && deptMatch && sectionMatch;
  });
};

const FacultyStudents: React.FC = () => {
  const [students, setStudents] = useState<ProcessedStudent[]>([]);
  const [hierarchyData, setHierarchyData] = useState<HierarchyGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedYear, setSelectedYear] = useState<string>('');
  const [selectedDepartment, setSelectedDepartment] = useState<string>('');
  const [selectedSection, setSelectedSection] = useState<string>('');
  const [viewMode, setViewMode] = useState<'hierarchy' | 'table'>('table');
  
  // Student profile modal state
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  
  // Available options for cascading filters
  const [availableYears, setAvailableYears] = useState<number[]>([]);
  const [availableDepartments, setAvailableDepartments] = useState<string[]>([]);
  const [availableSections, setAvailableSections] = useState<string[]>([]);
  const [filteredStudents, setFilteredStudents] = useState<ProcessedStudent[]>([]);

  const { toast } = useToast();

  // Handle student profile view
  const handleViewProfile = async (student: ProcessedStudent) => {
    console.log('Clicked student:', student); // Debug log
    try {
      // Fetch complete student details from database
      const { data, error } = await supabase
        .from('students')
        .select('*')
        .eq('id', student.id)
        .single();

      if (error) throw error;
      
      // Cast the data to Student type with optional fields
      setSelectedStudent(data as Student);
      setIsProfileOpen(true);
    } catch (error: any) {
      console.error('Error loading profile:', error); // Debug log
      toast({
        title: "Error",
        description: "Failed to load student profile",
        variant: "destructive",
      });
    }
  };

  // Close profile modal
  const handleCloseProfile = () => {
    setIsProfileOpen(false);
    setSelectedStudent(null);
  };

  useEffect(() => {
    const fetchStudents = async () => {
      try {
        const { data, error } = await supabase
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
        const processedStudents = processStudentData(data || []);
        setStudents(processedStudents);
        
        // Create hierarchy data
        const hierarchy = createHierarchyData(processedStudents);
        setHierarchyData(hierarchy);
        
        // Extract available options using unified functions
        const years = getUniqueYears(processedStudents);
        setAvailableYears(years);
        
        // Reset and update filtered students based on current selections
        const filtered = filterStudents(processedStudents, selectedYear, selectedDepartment, selectedSection);
        setFilteredStudents(filtered);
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

    fetchStudents();
  }, []);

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

  // Update filtered students when any filter changes
  useEffect(() => {
    const filtered = filterStudents(students, selectedYear, selectedDepartment, selectedSection);
    setFilteredStudents(filtered);
  }, [selectedYear, selectedDepartment, selectedSection, students]);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Students List</h1>
            <p className="text-muted-foreground">View all registered students by hierarchy</p>
          </div>
          <div className="flex items-center gap-2">
            <Select value={viewMode} onValueChange={(val) => setViewMode(val as 'hierarchy' | 'table')}>
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="hierarchy">Hierarchy View</SelectItem>
                <SelectItem value="table">Table View</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center gap-4">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by name or roll number..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
              
              {/* Cascading Filters */}
              <Card>
                <CardHeader>
                  <CardTitle>Filter Students</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-4 md:grid-cols-3">
                    <div className="space-y-2">
                      <Label>Step 1: Select Year</Label>
                      <Select value={selectedYear} onValueChange={(value) => setSelectedYear(value)}>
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
                      <Label>Step 2: Select Department</Label>
                      <Select 
                        value={selectedDepartment} 
                        onValueChange={(value) => setSelectedDepartment(value)}
                        disabled={!selectedYear}
                      >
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
                      <Label>Step 3: Select Section</Label>
                      <Select 
                        value={selectedSection} 
                        onValueChange={(value) => setSelectedSection(value)}
                        disabled={!selectedDepartment}
                      >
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
                  
                  {(selectedYear || selectedDepartment || selectedSection) && (
                    <div className="pt-4">
                      <Button
                        variant="outline"
                        onClick={() => {
                          setSelectedYear('');
                          setSelectedDepartment('');
                          setSelectedSection('');
                        }}
                      >
                        Clear Filters
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : viewMode === 'hierarchy' ? (
              <div className="space-y-6">
                {hierarchyData
                  .filter(yearGroup => 
                    !selectedYear || yearGroup.year.toString() === selectedYear
                  )
                  .map(yearGroup => (
                    <div key={yearGroup.year} className="space-y-4">
                      <div className="flex items-center gap-2">
                        <Users className="h-5 w-5 text-primary" />
                        <h2 className="text-xl font-semibold">{yearGroup.year}st Year</h2>
                        <span className="text-sm text-muted-foreground">({yearGroup.totalStudents} students)</span>
                      </div>
                      
                      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                        {yearGroup.departments
                          .filter(dept => 
                            !selectedDepartment || dept.name === selectedDepartment
                          )
                          .map(department => (
                            <Card key={`${yearGroup.year}-${department.name}`} className="overflow-hidden">
                              <CardHeader className="pb-3">
                                <div className="flex items-center justify-between">
                                  <CardTitle className="text-lg">{department.name}</CardTitle>
                                  <span className="text-sm text-muted-foreground">{department.totalStudents} students</span>
                                </div>
                              </CardHeader>
                              <CardContent className="space-y-3">
                                {department.sections
                                  .filter(section => 
                                    !selectedSection || section.name === selectedSection
                                  )
                                  .map(section => (
                                    <div key={section.name} className="border rounded-lg p-3">
                                      <div className="flex items-center justify-between mb-2">
                                        <h4 className="font-medium">Section {section.name}</h4>
                                        <span className="text-sm text-muted-foreground">{section.count} students</span>
                                      </div>
                                      <div className="space-y-1 max-h-32 overflow-y-auto">
                                        {section.students
                                          .filter(student => 
                                            searchQuery === '' || 
                                            student.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                                            student.roll_number.toLowerCase().includes(searchQuery.toLowerCase())
                                          )
                                          .slice(0, 5)
                                          .map(student => (
                                            <div key={student.id} className="flex items-center justify-between text-sm">
                                              <span className="font-medium">{student.roll_number}</span>
                                              <div className="flex items-center gap-2">
                                                <span>{student.name}</span>
                                                <span className={`px-1.5 py-0.5 rounded text-xs ${
                                                  student.status === 'Active' 
                                                    ? 'bg-green-100 text-green-700' 
                                                    : 'bg-red-100 text-red-700'
                                                }`}>
                                                  {student.status}
                                                </span>
                                              </div>
                                            </div>
                                          ))}
                                        {section.students.filter(student => 
                                          searchQuery === '' || 
                                          student.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                                          student.roll_number.toLowerCase().includes(searchQuery.toLowerCase())
                                        ).length > 5 && (
                                          <div className="text-xs text-muted-foreground text-center pt-1">
                                            ...and {section.students.filter(student => 
                                              searchQuery === '' || 
                                              student.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                                              student.roll_number.toLowerCase().includes(searchQuery.toLowerCase())
                                            ).length - 5} more
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                  ))}
                              </CardContent>
                            </Card>
                          ))}
                      </div>
                    </div>
                  ))}
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Roll Number</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Year</TableHead>
                    <TableHead>Department</TableHead>
                    <TableHead>Section</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredStudents
                    .filter(student => 
                      searchQuery === '' || 
                      student.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                      student.roll_number.toLowerCase().includes(searchQuery.toLowerCase())
                    )
                    .map((student) => (
                    <TableRow key={student.id}>
                      <TableCell className="font-medium">{student.roll_number}</TableCell>
                      <TableCell>{student.name}</TableCell>
                      <TableCell>{student.year}</TableCell>
                      <TableCell>{student.department || '-'}</TableCell>
                      <TableCell>{student.section}</TableCell>
                      <TableCell>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                          student.status === 'Active' 
                            ? 'bg-green-100 text-green-800' 
                            : 'bg-red-100 text-red-800'
                        }`}>
                          {student.status}
                        </span>
                      </TableCell>
                      <TableCell>{student.email || '-'}</TableCell>
                      <TableCell>
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            console.log('Profile button clicked!', student.name, student.id);
                            alert(`Profile clicked for: ${student.name}`);
                            handleViewProfile(student);
                          }}
                          className="cursor-pointer"
                        >
                          <User className="h-4 w-4 mr-1" />
                          Profile
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                  {filteredStudents.filter(student => 
                    searchQuery === '' || 
                    student.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                    student.roll_number.toLowerCase().includes(searchQuery.toLowerCase())
                  ).length === 0 && (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                        {searchQuery ? 'No students found matching your search' : 'No students found for selected criteria'}
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Test Button for Debugging */}
        <Card>
          <CardContent className="pt-6">
            <div className="space-y-2">
              <Button onClick={() => {
                console.log('Test button clicked');
                alert('Test button works!');
              }}>
                Test Alert
              </Button>
              <Button onClick={() => {
                console.log('Test dialog button clicked');
                setIsProfileOpen(true);
              }}>
                Test Dialog
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Student Profile Dialog */}
        <Dialog open={isProfileOpen} onOpenChange={setIsProfileOpen}>
          <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <User className="h-5 w-5" />
                Student Profile
              </DialogTitle>
            </DialogHeader>
            
            {selectedStudent && (
              <div className="space-y-6">
                {/* Basic Information */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                        <User className="h-6 w-6 text-primary" />
                      </div>
                      <div>
                        <h3 className="text-lg font-semibold">{selectedStudent.name}</h3>
                        <p className="text-sm text-muted-foreground">{selectedStudent.roll_number}</p>
                      </div>
                    </div>
                    
                    <div className="space-y-3">
                      <div className="flex items-center gap-2">
                        <Mail className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm">{selectedStudent.email || 'No email'}</span>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <Phone className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm">{selectedStudent.phone || 'No phone'}</span>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <MapPin className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm">{selectedStudent.address || 'No address'}</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label className="text-xs text-muted-foreground">Year</Label>
                        <p className="font-medium">{selectedStudent.year || '-'}</p>
                      </div>
                      <div>
                        <Label className="text-xs text-muted-foreground">Department</Label>
                        <p className="font-medium">{selectedStudent.department || '-'}</p>
                      </div>
                      <div>
                        <Label className="text-xs text-muted-foreground">Section</Label>
                        <p className="font-medium">{selectedStudent.section || '-'}</p>
                      </div>
                      <div>
                        <Label className="text-xs text-muted-foreground">Semester</Label>
                        <p className="font-medium">{selectedStudent.semester || '-'}</p>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label className="text-xs text-muted-foreground">Gender</Label>
                        <p className="font-medium">{selectedStudent.gender || '-'}</p>
                      </div>
                      <div>
                        <Label className="text-xs text-muted-foreground">Status</Label>
                        <p className="font-medium">{selectedStudent.status || 'Active'}</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Academic Information */}
                <div className="space-y-4">
                  <h4 className="text-sm font-semibold flex items-center gap-2">
                    <GraduationCap className="h-4 w-4" />
                    Academic Information
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label className="text-xs text-muted-foreground">Date of Birth</Label>
                      <p className="font-medium">
                        {selectedStudent.date_of_birth 
                          ? new Date(selectedStudent.date_of_birth).toLocaleDateString()
                          : '-'
                        }
                      </p>
                    </div>
                    <div>
                      <Label className="text-xs text-muted-foreground">Admission Date</Label>
                      <p className="font-medium">
                        {selectedStudent.admission_date 
                          ? new Date(selectedStudent.admission_date).toLocaleDateString()
                          : '-'
                        }
                      </p>
                    </div>
                  </div>
                </div>

                {/* Guardian Information */}
                <div className="space-y-4">
                  <h4 className="text-sm font-semibold flex items-center gap-2">
                    <Users className="h-4 w-4" />
                    Guardian Information
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label className="text-xs text-muted-foreground">Guardian Name</Label>
                      <p className="font-medium">{selectedStudent.guardian_name || '-'}</p>
                    </div>
                    <div>
                      <Label className="text-xs text-muted-foreground">Guardian Phone</Label>
                      <p className="font-medium">{selectedStudent.guardian_phone || '-'}</p>
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex justify-end gap-2 pt-4 border-t">
                  <Button variant="outline" onClick={handleCloseProfile}>
                    Close
                  </Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
};

export default FacultyStudents;
