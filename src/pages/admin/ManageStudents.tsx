import React, { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
  DialogTrigger,
} from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { signUpAsStudent } from '@/lib/auth';
import { Plus, Trash2, Search, Loader2, AlertCircle, Edit } from 'lucide-react';
import { useDepartments } from '@/hooks/useDepartments';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface Student {
  id: string;
  roll_number: string;
  name: string;
  email: string | null;
  department: string | null;
  department_id: string | null;
  semester: number | null;
  year: number;
  section: string;
  status: 'Active' | 'Inactive';
  created_at: string;
}

const ManageStudents: React.FC = () => {
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [addingStudent, setAddingStudent] = useState(false);
  const [editingStudent, setEditingStudent] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);

  // Form state
  const [newStudent, setNewStudent] = useState({
    roll_number: '',
    name: '',
    email: '',
    departmentId: '',
    semester: 1,
    year: 1,
    section: 'A',
    status: 'Active' as 'Active' | 'Inactive',
    password: '',
  });

  // Edit form state
  const [editStudent, setEditStudent] = useState({
    roll_number: '',
    name: '',
    email: '',
    departmentId: '',
    semester: 1,
    year: 1,
    section: 'A',
    status: 'Active' as 'Active' | 'Inactive',
  });

  const { data: departments = [], isLoading: departmentsLoading } = useDepartments();

  const { toast } = useToast();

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
          department_id,
          year,
          section,
          status,
          created_at,
          departments:department_id(name)
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;
      
      // Transform data to get department name from either field
      const transformedData = (data || []).map(student => ({
        id: student.id,
        roll_number: student.roll_number,
        name: student.name,
        email: student.email,
        semester: student.semester,
        year: (student as any).year || 1,
        section: (student as any).section || 'A',
        status: (student as any).status || 'Active',
        department: student.departments?.name || student.department || null,
        department_id: student.department_id,
        created_at: student.created_at
      }));
      
      setStudents(transformedData);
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
    fetchStudents();
  }, []);

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddingStudent(true);

    try {
      const trimmedRollNumber = newStudent.roll_number.trim().toUpperCase();
      // Use the entered email if provided, otherwise generate one
      const studentEmail = newStudent.email.trim() || `${trimmedRollNumber.toLowerCase()}@mits.ac.in`;

      // Create auth user - the trigger handle_new_user will do the rest!
      // We use adminMode = true to prevent logging out the current admin
      const { user: authUser, error: authError } = await signUpAsStudent(
        trimmedRollNumber,
        newStudent.password,
        newStudent.name,
        newStudent.departmentId,
        newStudent.email,
        true // adminMode = true
      );

      if (authError) throw new Error(authError);

      if (authUser) {
        // Update the student record with year and section since the trigger doesn't handle them
        const { error: updateError } = await supabase
          .from('students')
          .update({
            year: newStudent.year,
            section: newStudent.section,
            semester: newStudent.semester,
          })
          .eq('roll_number', trimmedRollNumber);

        if (updateError) throw updateError;

        toast({
          title: "Success",
          description: "Student added successfully",
        });

        setIsAddDialogOpen(false);
        setNewStudent({
          roll_number: '',
          name: '',
          email: '',
          departmentId: '',
          semester: 1,
          year: 1,
          section: 'A',
          status: 'Active',
          password: '',
        });

        // Wait a small moment for the trigger to finish before refreshing
        setTimeout(fetchStudents, 500);
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setAddingStudent(false);
    }
  };

  const handleDeleteStudent = async (id: string) => {
    if (!confirm('Are you sure you want to delete this student?')) return;

    try {
      const { error } = await supabase
        .from('students')
        .delete()
        .eq('id', id);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Student deleted successfully",
      });
      fetchStudents();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleEditStudent = (student: Student) => {
    setSelectedStudent(student);
    
    // Use department_id if available, otherwise fallback to finding by name
    const departmentId = student.department_id || 
      (departments.find(dept => dept.name === student.department)?.id || '');
    
    setEditStudent({
      roll_number: student.roll_number,
      name: student.name,
      email: student.email || '',
      departmentId: departmentId,
      semester: student.semester || 1,
      year: student.year || 1,
      section: student.section || 'A',
      status: student.status || 'Active',
    });
    setIsEditDialogOpen(true);
  };

  const handleUpdateStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent) return;

    setEditingStudent(true);

    try {
      const { error } = await supabase
        .from('students')
        .update({
          name: editStudent.name,
          email: editStudent.email || null,
          department_id: editStudent.departmentId || null,
          department: departments.find(dept => dept.id === editStudent.departmentId)?.name || null,
          semester: editStudent.semester,
          year: editStudent.year,
          section: editStudent.section,
        })
        .eq('id', selectedStudent.id);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Student updated successfully",
      });

      setIsEditDialogOpen(false);
      setSelectedStudent(null);
      
      // Wait a moment for database to update, then refresh
      setTimeout(() => {
        fetchStudents();
      }, 500);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setEditingStudent(false);
    }
  };

  const filteredStudents = students.filter(
    (s) =>
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.roll_number.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Manage Students</h1>
            <p className="text-muted-foreground">Add, view, or remove students</p>
          </div>
          <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
            <DialogTrigger asChild>
              <Button className="gradient-student text-primary-foreground">
                <Plus className="h-4 w-4 mr-2" />
                Add Student
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add New Student</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleAddStudent} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Roll Number *</Label>
                    <Input
                      required
                      value={newStudent.roll_number}
                      onChange={(e) => setNewStudent({ ...newStudent, roll_number: e.target.value.toUpperCase() })}
                      placeholder="CS2021001"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Full Name *</Label>
                    <Input
                      required
                      value={newStudent.name}
                      onChange={(e) => setNewStudent({ ...newStudent, name: e.target.value })}
                      placeholder="John Doe"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Email (optional)</Label>
                  <Input
                    type="email"
                    value={newStudent.email}
                    onChange={(e) => setNewStudent({ ...newStudent, email: e.target.value })}
                    placeholder="john@example.com"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Year</Label>
                    <Select
                      value={newStudent.year.toString()}
                      onValueChange={(val) => setNewStudent({ ...newStudent, year: parseInt(val) })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select Year" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1">1st Year</SelectItem>
                        <SelectItem value="2">2nd Year</SelectItem>
                        <SelectItem value="3">3rd Year</SelectItem>
                        <SelectItem value="4">4th Year</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Department</Label>
                    <Select
                      value={newStudent.departmentId}
                      onValueChange={(val) => setNewStudent({ ...newStudent, departmentId: val })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder={departmentsLoading ? "Loading..." : "Select Department"} />
                      </SelectTrigger>
                      <SelectContent>
                        {departments.map((dept) => (
                          <SelectItem key={dept.id} value={dept.id}>
                            {dept.name} ({dept.code})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Section</Label>
                    <Select
                      value={newStudent.section}
                      onValueChange={(val) => setNewStudent({ ...newStudent, section: val })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select Section" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="A">Section A</SelectItem>
                        <SelectItem value="B">Section B</SelectItem>
                        <SelectItem value="C">Section C</SelectItem>
                        <SelectItem value="D">Section D</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Status</Label>
                    <Select
                      value={newStudent.status}
                      onValueChange={(val) => setNewStudent({ ...newStudent, status: val as 'Active' | 'Inactive' })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select Status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Active">Active</SelectItem>
                        <SelectItem value="Inactive">Inactive</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Password *</Label>
                  <Input
                    required
                    type="password"
                    minLength={6}
                    value={newStudent.password}
                    onChange={(e) => setNewStudent({ ...newStudent, password: e.target.value })}
                    placeholder="Min 6 characters"
                  />
                </div>
                <Button type="submit" className="w-full" disabled={addingStudent}>
                  {addingStudent ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Adding...
                    </>
                  ) : (
                    'Add Student'
                  )}
                </Button>
              </form>
            </DialogContent>
          </Dialog>

          {/* Edit Student Dialog */}
          <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Edit Student</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleUpdateStudent} className="space-y-4">
                <div className="space-y-2">
                  <Label>Roll Number</Label>
                  <Input
                    value={editStudent.roll_number}
                    disabled
                    className="bg-muted"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Full Name *</Label>
                  <Input
                    required
                    value={editStudent.name}
                    onChange={(e) => setEditStudent({ ...editStudent, name: e.target.value })}
                    placeholder="John Doe"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Email (optional)</Label>
                  <Input
                    type="email"
                    value={editStudent.email}
                    onChange={(e) => setEditStudent({ ...editStudent, email: e.target.value })}
                    placeholder="john@example.com"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Year</Label>
                    <Select
                      value={editStudent.year.toString()}
                      onValueChange={(val) => setEditStudent({ ...editStudent, year: parseInt(val) })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select Year" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1">1st Year</SelectItem>
                        <SelectItem value="2">2nd Year</SelectItem>
                        <SelectItem value="3">3rd Year</SelectItem>
                        <SelectItem value="4">4th Year</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Department</Label>
                    <Select
                      value={editStudent.departmentId}
                      onValueChange={(val) => setEditStudent({ ...editStudent, departmentId: val })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder={departmentsLoading ? "Loading..." : "Select Department"} />
                      </SelectTrigger>
                      <SelectContent>
                        {departments.map((dept) => (
                          <SelectItem key={dept.id} value={dept.id}>
                            {dept.name} ({dept.code})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Section</Label>
                    <Select
                      value={editStudent.section}
                      onValueChange={(val) => setEditStudent({ ...editStudent, section: val })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select Section" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="A">Section A</SelectItem>
                        <SelectItem value="B">Section B</SelectItem>
                        <SelectItem value="C">Section C</SelectItem>
                        <SelectItem value="D">Section D</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Status</Label>
                    <Select
                      value={editStudent.status}
                      onValueChange={(val) => setEditStudent({ ...editStudent, status: val as 'Active' | 'Inactive' })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select Status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Active">Active</SelectItem>
                        <SelectItem value="Inactive">Inactive</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <Button type="submit" className="w-full" disabled={editingStudent}>
                  {editingStudent ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Updating...
                    </>
                  ) : (
                    'Update Student'
                  )}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by name or roll number..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : filteredStudents.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No students found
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
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredStudents.map((student) => (
                    <TableRow key={student.id}>
                      <TableCell className="font-medium">{student.roll_number}</TableCell>
                      <TableCell>{student.name}</TableCell>
                      <TableCell>{student.year || 1}</TableCell>
                      <TableCell>{student.department || '-'}</TableCell>
                      <TableCell>{student.section || 'A'}</TableCell>
                      <TableCell>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                          student.status === 'Active' 
                            ? 'bg-green-100 text-green-800' 
                            : 'bg-red-100 text-red-800'
                        }`}>
                          {student.status || 'Active'}
                        </span>
                      </TableCell>
                      <TableCell>{student.email || '-'}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleEditStudent(student)}
                            className="text-blue-600 hover:text-blue-700"
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteStudent(student.id)}
                            className="text-destructive hover:text-destructive"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default ManageStudents;
