import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { LoginForm } from '@/components/auth/LoginForm';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { GraduationCap, ArrowLeft, Loader2 } from 'lucide-react';

const Auth: React.FC = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (user && !loading) {
      navigate(`/dashboard/${user.role}`);
    }
  }, [user, loading, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#020817]">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-10 w-10 text-primary animate-spin" />
          <p className="text-white/60 text-sm animate-pulse">Authenticating...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#020817] text-white flex flex-col overflow-x-hidden selection:bg-primary/30">
      {/* Mesh Gradient Background */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[10%] left-[10%] w-[40%] h-[40%] rounded-full bg-primary/10 blur-[120px] animate-float" style={{ animationDuration: '8s' }} />
        <div className="absolute bottom-[10%] right-[10%] w-[40%] h-[40%] rounded-full bg-accent/10 blur-[120px] animate-float" style={{ animationDuration: '10s', animationDelay: '1s' }} />
      </div>

      {/* Header */}
      <header className="relative z-10 p-6 border-b border-white/5 bg-black/20 backdrop-blur-md">
        <div className="container mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => navigate('/')}>
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-lg shadow-primary/20 overflow-hidden">
              <img src="/app_logo.png" alt="Logo" className="w-full h-full object-cover scale-150" />
            </div>
            <span className="text-xl font-bold tracking-tight text-white">New Gen <span className="text-primary">Attendance</span></span>
          </div>
          <Button variant="ghost" onClick={() => navigate('/')} className="text-white/60 hover:text-white">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Home
          </Button>
        </div>
      </header>

      {/* Main content */}
      <main className="relative z-10 flex-1 flex items-center justify-center p-6 py-12">
        <div className="w-full max-w-md animate-slide-up">
          <LoginForm />
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 py-8 text-center text-sm text-white/20 border-t border-white/5 bg-black/20">
        <p>© 2024 Attendance Management System. All rights reserved.</p>
      </footer>
    </div>
  );
};

export default Auth;
