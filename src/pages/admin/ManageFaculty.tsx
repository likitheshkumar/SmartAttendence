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
import { signUpAsFaculty } from '@/lib/auth';
import { Plus, Trash2, Search, Loader2, Edit } from 'lucide-react';

interface Faculty {
  id: string;
  name: string;
  email: string;
  department: string | null;
  created_at: string;
}

const ManageFaculty: React.FC = () => {
  const [faculty, setFaculty] = useState<Faculty[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [addingFaculty, setAddingFaculty] = useState(false);
  const [editingFaculty, setEditingFaculty] = useState(false);
  const [selectedFaculty, setSelectedFaculty] = useState<Faculty | null>(null);

  // Form state
  const [newFaculty, setNewFaculty] = useState({
    name: '',
    email: '',
    department: '',
    password: '',
  });

  // Edit form state
  const [editFaculty, setEditFaculty] = useState({
    name: '',
    email: '',
    department: '',
  });

  const { toast } = useToast();

  const fetchFaculty = async () => {
    try {
      const { data, error } = await supabase
        .from('faculty')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setFaculty(data || []);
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
    fetchFaculty();
  }, []);

  const handleAddFaculty = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddingFaculty(true);

    try {
      const facultyEmail = newFaculty.email.trim().toLowerCase();

      // Create auth user - the trigger handle_new_user will do the rest!
      // We use adminMode = true to prevent logging out the current admin
      // Note: secretCode is not needed for admin-led faculty creation if the trigger handles it,
      // but the function signature requires it. We'll pass a dummy or use the actual one.
      const { user: authUser, error: authError } = await signUpAsFaculty(
        facultyEmail,
        newFaculty.password,
        newFaculty.name,
        'ADMIN_CREATION', // Dummy secret code since admin bypasses check or we handle it in trigger
        true // adminMode = true
      );

      if (authError) throw new Error(authError);

      if (authUser) {
        toast({
          title: "Success",
          description: "Faculty member added successfully",
        });

        setIsAddDialogOpen(false);
        setNewFaculty({
          name: '',
          email: '',
          department: '',
          password: '',
        });

        // Wait a small moment for the trigger to finish before refreshing
        setTimeout(fetchFaculty, 500);
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setAddingFaculty(false);
    }
  };

  const handleDeleteFaculty = async (id: string) => {
    if (!confirm('Are you sure you want to delete this faculty member?')) return;

    try {
      const { error } = await supabase
        .from('faculty')
        .delete()
        .eq('id', id);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Faculty member deleted successfully",
      });
      fetchFaculty();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleEditFaculty = (member: Faculty) => {
    setSelectedFaculty(member);
    setEditFaculty({
      name: member.name,
      email: member.email,
      department: member.department || '',
    });
    setIsEditDialogOpen(true);
  };

  const handleUpdateFaculty = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFaculty) return;

    setEditingFaculty(true);

    try {
      const { error } = await supabase
        .from('faculty')
        .update({
          name: editFaculty.name,
          email: editFaculty.email,
          department: editFaculty.department || null,
        })
        .eq('id', selectedFaculty.id);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Faculty member updated successfully",
      });

      setIsEditDialogOpen(false);
      setSelectedFaculty(null);
      fetchFaculty();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setEditingFaculty(false);
    }
  };

  const filteredFaculty = faculty.filter(
    (f) =>
      f.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      f.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Manage Faculty</h1>
            <p className="text-muted-foreground">Add, view, or remove faculty members</p>
          </div>
          <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
            <DialogTrigger asChild>
              <Button className="gradient-faculty text-primary-foreground">
                <Plus className="h-4 w-4 mr-2" />
                Add Faculty
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add New Faculty</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleAddFaculty} className="space-y-4">
                <div className="space-y-2">
                  <Label>Full Name *</Label>
                  <Input
                    required
                    value={newFaculty.name}
                    onChange={(e) => setNewFaculty({ ...newFaculty, name: e.target.value })}
                    placeholder="Dr. Jane Smith"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Email *</Label>
                  <Input
                    required
                    type="email"
                    value={newFaculty.email}
                    onChange={(e) => setNewFaculty({ ...newFaculty, email: e.target.value })}
                    placeholder="faculty@example.com"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Department</Label>
                  <Input
                    value={newFaculty.department}
                    onChange={(e) => setNewFaculty({ ...newFaculty, department: e.target.value })}
                    placeholder="Computer Science"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Password *</Label>
                  <Input
                    required
                    type="password"
                    minLength={6}
                    value={newFaculty.password}
                    onChange={(e) => setNewFaculty({ ...newFaculty, password: e.target.value })}
                    placeholder="Min 6 characters"
                  />
                </div>
                <Button type="submit" className="w-full" disabled={addingFaculty}>
                  {addingFaculty ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Adding...
                    </>
                  ) : (
                    'Add Faculty'
                  )}
                </Button>
              </form>
            </DialogContent>
          </Dialog>

          {/* Edit Faculty Dialog */}
          <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Edit Faculty Member</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleUpdateFaculty} className="space-y-4">
                <div className="space-y-2">
                  <Label>Full Name *</Label>
                  <Input
                    required
                    value={editFaculty.name}
                    onChange={(e) => setEditFaculty({ ...editFaculty, name: e.target.value })}
                    placeholder="Dr. Jane Smith"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Email *</Label>
                  <Input
                    required
                    type="email"
                    value={editFaculty.email}
                    onChange={(e) => setEditFaculty({ ...editFaculty, email: e.target.value })}
                    placeholder="faculty@example.com"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Department</Label>
                  <Input
                    value={editFaculty.department}
                    onChange={(e) => setEditFaculty({ ...editFaculty, department: e.target.value })}
                    placeholder="Computer Science"
                  />
                </div>
                <Button type="submit" className="w-full" disabled={editingFaculty}>
                  {editingFaculty ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Updating...
                    </>
                  ) : (
                    'Update Faculty'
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
                  placeholder="Search by name or email..."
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
            ) : filteredFaculty.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No faculty members found
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Department</TableHead>
                    <TableHead>Joined</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredFaculty.map((member) => (
                    <TableRow key={member.id}>
                      <TableCell className="font-medium">{member.name}</TableCell>
                      <TableCell>{member.email}</TableCell>
                      <TableCell>{member.department || '-'}</TableCell>
                      <TableCell>{new Date(member.created_at).toLocaleDateString()}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleEditFaculty(member)}
                            className="text-blue-600 hover:text-blue-700"
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteFaculty(member.id)}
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

export default ManageFaculty;
