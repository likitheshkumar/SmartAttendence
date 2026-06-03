import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { useDepartments } from '@/hooks/useDepartments';
import {
  signInAsAdmin,
  signInAsFaculty,
  signInAsStudent,
  signUpAsFaculty,
  signUpAsStudent
} from '@/lib/auth';
import {
  adminLoginSchema,
  facultyLoginSchema,
  facultySignUpSchema,
  studentLoginSchema,
  studentSignUpSchema,
} from '@/lib/validations';
import { Shield, GraduationCap, Users, Loader2, Eye, EyeOff, AlertCircle } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

type RoleTab = 'admin' | 'faculty' | 'student';

export const LoginForm: React.FC = () => {
  const [activeRole, setActiveRole] = useState<RoleTab>('student');
  const [isSignUp, setIsSignUp] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // Form states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [rollNumber, setRollNumber] = useState('');
  const [secretCode, setSecretCode] = useState('');
  const [departmentId, setDepartmentId] = useState('');

  const { toast } = useToast();
  const { setUser } = useAuth();
  const navigate = useNavigate();
  const { data: departments = [], isLoading: departmentsLoading } = useDepartments();

  const resetForm = () => {
    setEmail('');
    setPassword('');
    setName('');
    setRollNumber('');
    setSecretCode('');
    setDepartmentId('');
    setFormErrors({});
  };

  const validateForm = (): boolean => {
    try {
      if (activeRole === 'admin') {
        adminLoginSchema.parse({ email, password });
      } else if (activeRole === 'faculty') {
        if (isSignUp) {
          facultySignUpSchema.parse({ name, email, password, secretCode });
        } else {
          facultyLoginSchema.parse({ email, password });
        }
      } else {
        if (isSignUp) {
          studentSignUpSchema.parse({ name, rollNumber, password, departmentId });
        } else {
          studentLoginSchema.parse({ rollNumber, password });
        }
      }
      setFormErrors({});
      return true;
    } catch (err: any) {
      if (err.errors) {
        const errors: Record<string, string> = {};
        err.errors.forEach((e: any) => {
          const field = e.path[0];
          errors[field] = e.message;
        });
        setFormErrors(errors);
      }
      return false;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setLoading(true);

    try {
      let result: { user: any; error: string | null };

      if (activeRole === 'admin') {
        result = await signInAsAdmin(email, password);
      } else if (activeRole === 'faculty') {
        if (isSignUp) {
          result = await signUpAsFaculty(email, password, name, secretCode);
        } else {
          result = await signInAsFaculty(email, password);
        }
      } else {
        if (isSignUp) {
          result = await signUpAsStudent(rollNumber, password, name, departmentId);
        } else {
          result = await signInAsStudent(rollNumber, password);
        }
      }

      if (result.error) {
        toast({
          title: "Authentication Failed",
          description: result.error,
          variant: "destructive",
        });
      } else if (result.user) {
        setUser(result.user);
        toast({
          title: isSignUp ? "Account Created!" : "Welcome Back!",
          description: `Logged in as ${result.user.name || result.user.email}`,
        });
        navigate(`/dashboard/${result.user.role}`);
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "An unexpected error occurred",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const getRoleIcon = (role: RoleTab) => {
    switch (role) {
      case 'admin': return <Shield className="h-4 w-4" />;
      case 'faculty': return <Users className="h-4 w-4" />;
      case 'student': return <GraduationCap className="h-4 w-4" />;
    }
  };

  const getRoleGradient = (role: RoleTab) => {
    switch (role) {
      case 'admin': return 'gradient-admin';
      case 'faculty': return 'gradient-faculty';
      case 'student': return 'gradient-student';
    }
  };

  const ErrorMessage: React.FC<{ field: string }> = ({ field }) => {
    if (!formErrors[field]) return null;
    return (
      <p className="text-sm text-destructive flex items-center gap-1 mt-1">
        <AlertCircle className="h-3 w-3" />
        {formErrors[field]}
      </p>
    );
  };

  return (
    <Card className="glass-card border-white/10 shadow-2xl shadow-black/50 overflow-hidden">
      <CardHeader className="text-center pb-2 relative z-10">
        <CardTitle className="text-3xl font-extrabold tracking-tight text-white mb-2">
          {isSignUp ? 'Join the Journey' : 'Access Hub'}
        </CardTitle>
        <CardDescription className="text-white/40 font-medium">
          {isSignUp ? 'Register for your professional account' : 'Welcome back to your academic workspace'}
        </CardDescription>
      </CardHeader>

      <CardContent className="relative z-10 p-8">
        <Tabs value={activeRole} onValueChange={(v) => { setActiveRole(v as RoleTab); resetForm(); setIsSignUp(false); }} className="w-full">
          <TabsList className="grid w-full grid-cols-3 mb-8 bg-white/5 p-1 rounded-xl">
            <TabsTrigger value="student" className="flex items-center gap-2 rounded-lg data-[state=active]:bg-primary data-[state=active]:text-white text-white/50 py-3">
              <GraduationCap className="h-4 w-4" />
              Student
            </TabsTrigger>
            <TabsTrigger value="faculty" className="flex items-center gap-2 rounded-lg data-[state=active]:bg-faculty data-[state=active]:text-white text-white/50 py-3">
              <Users className="h-4 w-4" />
              Faculty
            </TabsTrigger>
            <TabsTrigger value="admin" className="flex items-center gap-2 rounded-lg data-[state=active]:bg-admin data-[state=active]:text-white text-white/50 py-3">
              <Shield className="h-4 w-4" />
              Admin
            </TabsTrigger>
          </TabsList>

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Admin Login */}
            <TabsContent value="admin" className="space-y-5 mt-0 animate-fade-in">
              <div className="p-4 bg-white/5 rounded-xl border border-white/10 flex items-start gap-3 mb-2">
                <AlertCircle className="h-5 w-5 text-primary mt-0.5 shrink-0" />
                <p className="text-sm text-white/60 leading-relaxed">
                  Admin login uses encrypted credentials. Authorized access only.
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="admin-email" className="text-white/60 text-xs uppercase tracking-wider font-bold">Identity</Label>
                <Input
                  id="admin-email"
                  type="text"
                  placeholder="admin@1234"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="bg-white/5 border-white/10 text-white placeholder:text-white/20 h-12 rounded-xl focus:ring-primary/50 focus:border-primary/50 transition-all"
                  required
                />
                <ErrorMessage field="email" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="admin-password" className="text-white/60 text-xs uppercase tracking-wider font-bold">Passkey</Label>
                <div className="relative">
                  <Input
                    id="admin-password"
                    type={showPassword ? "text" : "password"}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="bg-white/5 border-white/10 text-white placeholder:text-white/20 h-12 rounded-xl focus:ring-primary/50 focus:border-primary/50 pr-12 transition-all"
                    required
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-1 top-1 h-10 w-10 p-0 text-white/30 hover:text-white hover:bg-transparent"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </Button>
                </div>
                <ErrorMessage field="password" />
              </div>
            </TabsContent>

            {/* Faculty Login/Signup */}
            <TabsContent value="faculty" className="space-y-5 mt-0 animate-fade-in">
              {isSignUp && (
                <div className="space-y-2">
                  <Label htmlFor="faculty-name" className="text-white/60 text-xs uppercase tracking-wider font-bold">Full Name</Label>
                  <Input
                    id="faculty-name"
                    type="text"
                    placeholder="Academic Title & Name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="bg-white/5 border-white/10 text-white placeholder:text-white/20 h-12 rounded-xl focus:ring-faculty/50 focus:border-faculty/50 transition-all"
                    required
                  />
                  <ErrorMessage field="name" />
                </div>
              )}
              <div className="space-y-2">
                <Label htmlFor="faculty-email" className="text-white/60 text-xs uppercase tracking-wider font-bold">Official Email</Label>
                <Input
                  id="faculty-email"
                  type="email"
                  placeholder="faculty@mits.ac.in"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="bg-white/5 border-white/10 text-white placeholder:text-white/20 h-12 rounded-xl focus:ring-faculty/50 focus:border-faculty/50 transition-all"
                  required
                />
                <ErrorMessage field="email" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="faculty-password" className="text-white/60 text-xs uppercase tracking-wider font-bold">Password</Label>
                <div className="relative">
                  <Input
                    id="faculty-password"
                    type={showPassword ? "text" : "password"}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="bg-white/5 border-white/10 text-white placeholder:text-white/20 h-12 rounded-xl focus:ring-faculty/50 focus:border-faculty/50 pr-12 transition-all"
                    required
                    minLength={6}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-1 top-1 h-10 w-10 p-0 text-white/30 hover:text-white hover:bg-transparent"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </Button>
                </div>
                <ErrorMessage field="password" />
              </div>
              {isSignUp && (
                <div className="space-y-2">
                  <Label htmlFor="faculty-secret" className="text-white/60 text-xs uppercase tracking-wider font-bold">Secret Code</Label>
                  <Input
                    id="faculty-secret"
                    type="password"
                    placeholder="Authorization token"
                    value={secretCode}
                    onChange={(e) => setSecretCode(e.target.value)}
                    className="bg-white/5 border-white/10 text-white placeholder:text-white/20 h-12 rounded-xl focus:ring-faculty/50 focus:border-faculty/50 transition-all"
                    required
                  />
                  <ErrorMessage field="secretCode" />
                </div>
              )}
            </TabsContent>

            {/* Student Login/Signup */}
            <TabsContent value="student" className="space-y-5 mt-0 animate-fade-in">
              {isSignUp && (
                <div className="space-y-2">
                  <Label htmlFor="student-name" className="text-white/60 text-xs uppercase tracking-wider font-bold">Full Name</Label>
                  <Input
                    id="student-name"
                    type="text"
                    placeholder="Your legal name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="bg-white/5 border-white/10 text-white placeholder:text-white/20 h-12 rounded-xl focus:ring-student/50 focus:border-student/50 transition-all"
                    required
                  />
                  <ErrorMessage field="name" />
                </div>
              )}
              <div className="space-y-2">
                <Label htmlFor="student-roll" className="text-white/60 text-xs uppercase tracking-wider font-bold">Roll Number</Label>
                <Input
                  id="student-roll"
                  type="text"
                  placeholder="e.g., CS2021001"
                  value={rollNumber}
                  onChange={(e) => setRollNumber(e.target.value.toUpperCase())}
                  className="bg-white/5 border-white/10 text-white placeholder:text-white/20 h-12 rounded-xl focus:ring-student/50 focus:border-student/50 transition-all"
                  required
                />
                <ErrorMessage field="rollNumber" />
              </div>
              {isSignUp && (
                <div className="space-y-2">
                  <Label htmlFor="student-department" className="text-white/60 text-xs uppercase tracking-wider font-bold">Department</Label>
                  <Select value={departmentId} onValueChange={setDepartmentId} required>
                    <SelectTrigger id="student-department" className="bg-white/5 border-white/10 text-white h-12 rounded-xl focus:ring-student/50 focus:border-student/50 transition-all">
                      <SelectValue placeholder={departmentsLoading ? "Fetching..." : "Select Branch"} />
                    </SelectTrigger>
                    <SelectContent className="bg-[#0f172a] border-white/10 text-white">
                      {departments.map((dept) => (
                        <SelectItem key={dept.id} value={dept.id} className="hover:bg-white/5 cursor-pointer">
                          {dept.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <ErrorMessage field="departmentId" />
                </div>
              )}
              <div className="space-y-2">
                <Label htmlFor="student-password" className="text-white/60 text-xs uppercase tracking-wider font-bold">Password</Label>
                <div className="relative">
                  <Input
                    id="student-password"
                    type={showPassword ? "text" : "password"}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="bg-white/5 border-white/10 text-white placeholder:text-white/20 h-12 rounded-xl focus:ring-student/50 focus:border-student/50 pr-12 transition-all"
                    required
                    minLength={6}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-1 top-1 h-10 w-10 p-0 text-white/30 hover:text-white hover:bg-transparent"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </Button>
                </div>
                <ErrorMessage field="password" />
              </div>
            </TabsContent>

            <Button
              type="submit"
              className={`w-full h-14 rounded-xl text-lg font-bold shadow-xl transition-all hover:scale-[1.02] active:scale-[0.98] ${getRoleGradient(activeRole)} text-white`}
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  Processing...
                </>
              ) : (
                <div className="flex items-center justify-center gap-2">
                  {getRoleIcon(activeRole)}
                  <span>{isSignUp ? 'Initialize Account' : 'Authenticate'}</span>
                </div>
              )}
            </Button>
          </form>

          {activeRole !== 'admin' && (
            <div className="mt-8 text-center">
              <button
                type="button"
                onClick={() => { setIsSignUp(!isSignUp); resetForm(); }}
                className="text-white/40 hover:text-white text-sm transition-colors font-medium border-b border-white/5 hover:border-white/20 pb-1"
              >
                {isSignUp
                  ? 'Identify with existing account'
                  : "Need an account? New enrollment"}
              </button>
            </div>
          )}
        </Tabs>
      </CardContent>
    </Card>
  );
};
