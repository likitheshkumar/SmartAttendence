import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { GraduationCap, Users, Shield, ArrowRight, CheckCircle, BarChart3, BookOpen } from 'lucide-react';

const Index: React.FC = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (user && !loading) {
      navigate(`/dashboard/${user.role}`);
    }
  }, [user, loading, navigate]);

  const features = [
    { icon: CheckCircle, title: 'Real-time Tracking', text: 'Monitor attendance in real-time with instant updates.' },
    { icon: Users, title: 'Task Management', text: 'Seamlessly assign and manage tasks for all users.' },
    { icon: BarChart3, title: 'Academic Insights', text: 'In-depth analytics for performance and progress.' },
    { icon: BookOpen, title: 'Course Library', text: 'Access a library of skill development courses anytime.' },
  ];

  return (
    <div className="min-h-screen bg-[#020817] text-white selection:bg-primary/30 selection:text-primary-foreground overflow-x-hidden">
      {/* Mesh Gradient Background */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-[10%] -left-[10%] w-[40%] h-[40%] rounded-full bg-primary/20 blur-[120px] animate-float" style={{ animationDuration: '8s' }} />
        <div className="absolute top-[20%] -right-[5%] w-[35%] h-[35%] rounded-full bg-accent/20 blur-[100px] animate-float" style={{ animationDuration: '10s', animationDelay: '1s' }} />
        <div className="absolute -bottom-[10%] left-[20%] w-[45%] h-[45%] rounded-full bg-admin/10 blur-[130px] animate-float" style={{ animationDuration: '12s', animationDelay: '2s' }} />
      </div>

      {/* Navigation */}
      <nav className="relative z-10 border-b border-white/5 bg-black/20 backdrop-blur-md">
        <div className="container mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-lg shadow-primary/20 overflow-hidden">
              <img src="/app_logo.png" alt="Logo" className="w-full h-full object-cover scale-150" />
            </div>
            <span className="text-xl font-bold tracking-tight text-white">New Gen <span className="text-primary">Attendance</span></span>
          </div>
          <Button
            variant="ghost"
            className="text-white/80 hover:text-white hover:bg-white/5"
            onClick={() => navigate('/auth')}
          >
            Sign In
          </Button>
        </div>
      </nav>

      {/* Hero Section */}
      <div className="relative z-10 container mx-auto px-6 pt-20 pb-32 md:pt-32 md:pb-48">
        <div className="max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-sm text-primary-foreground/80 mb-8 animate-fade-in">
            <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
            The Future of Academic Management
          </div>

          <h1 className="text-5xl md:text-7xl font-extrabold mb-8 tracking-tight leading-[1.1] animate-slide-up">
            New Gen <span className="text-gradient">Attendance</span> & <br />
            <span className="text-gradient">Academic</span> Intelligence
          </h1>

          <p className="text-lg md:text-xl text-white/60 mb-12 max-w-2xl mx-auto animate-slide-up" style={{ animationDelay: '100ms' }}>
            A powerful, intuitive, and secure platform designed to streamline
            institutional workflows and empower academic success.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 animate-scale-in" style={{ animationDelay: '200ms' }}>
            <Button
              size="lg"
              onClick={() => navigate('/auth')}
              className="w-full sm:w-auto h-14 px-8 text-lg bg-primary hover:bg-primary/90 shadow-xl shadow-primary/20 group"
            >
              Get Started Now
              <ArrowRight className="ml-2 h-5 w-5 transition-transform group-hover:translate-x-1" />
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="w-full sm:w-auto h-14 px-8 text-lg border-white/10 hover:bg-white/5 bg-transparent"
              onClick={() => {
                const element = document.getElementById('features');
                element?.scrollIntoView({ behavior: 'smooth' });
              }}
            >
              Explore Features
            </Button>
          </div>
        </div>
      </div>

      {/* Role Showcase */}
      <div id="features" className="relative z-10 container mx-auto px-6 -mt-24 mb-32">
        <div className="grid md:grid-cols-3 gap-6">
          <div className="glass-card p-8 rounded-3xl group hover:border-primary/50 transition-all duration-500 animate-slide-up" style={{ animationDelay: '300ms' }}>
            <div className="w-14 h-14 rounded-2xl bg-admin/20 flex items-center justify-center mb-6 border border-admin/30 group-hover:scale-110 transition-transform">
              <Shield className="h-7 w-7 text-admin" />
            </div>
            <h3 className="text-xl font-bold mb-3">Admin Authority</h3>
            <p className="text-white/50 text-sm leading-relaxed">
              Global oversight with powerful management tools. Control users, settings, and institutional parameters with precision.
            </p>
          </div>

          <div className="glass-card p-8 rounded-3xl group hover:border-primary/50 transition-all duration-500 animate-slide-up" style={{ animationDelay: '400ms' }}>
            <div className="w-14 h-14 rounded-2xl bg-faculty/20 flex items-center justify-center mb-6 border border-faculty/30 group-hover:scale-110 transition-transform">
              <Users className="h-7 w-7 text-primary" />
            </div>
            <h3 className="text-xl font-bold mb-3">Faculty Excellence</h3>
            <p className="text-white/50 text-sm leading-relaxed">
              Streamlined attendance marking and task assignment. Dedicate more time to teaching and less to administrative overhead.
            </p>
          </div>

          <div className="glass-card p-8 rounded-3xl group hover:border-primary/50 transition-all duration-500 animate-slide-up" style={{ animationDelay: '500ms' }}>
            <div className="w-14 h-14 rounded-2xl bg-student/20 flex items-center justify-center mb-6 border border-student/30 group-hover:scale-110 transition-transform">
              <GraduationCap className="h-7 w-7 text-student" />
            </div>
            <h3 className="text-xl font-bold mb-3">Student Progress</h3>
            <p className="text-white/50 text-sm leading-relaxed">
              Track attendance, monitor task deadlines, and view results. A centralized hub for your academic journey.
            </p>
          </div>
        </div>
      </div>

      {/* Feature Grid */}
      <div className="relative z-10 container mx-auto px-6 py-24 border-t border-white/5">
        <div className="max-w-2xl mb-16 px-4">
          <h2 className="text-3xl md:text-4xl font-bold mb-4 tracking-tight">Everything you need for <span className="text-primary">Academic Excellence</span></h2>
          <p className="text-white/50">Our platform is built with modularity and performance at its core, ensuring a seamless experience for every member of your institution.</p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {features.map((feature, index) => (
            <div key={index} className="p-4 group">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center mb-6 group-hover:bg-primary/20 transition-colors">
                <feature.icon className="h-5 w-5 text-primary" />
              </div>
              <h4 className="font-bold mb-2 group-hover:text-primary transition-colors">{feature.title}</h4>
              <p className="text-sm text-white/40 leading-relaxed">{feature.text}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Footer */}
      <footer className="relative z-10 pt-24 pb-12 border-t border-white/5 bg-black/40">
        <div className="container mx-auto px-6">
          <div className="flex flex-col md:flex-row justify-between items-center gap-8 mb-12">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center overflow-hidden">
                <img src="/app_logo.png" alt="Logo" className="w-full h-full object-cover scale-150" />
              </div>
              <span className="text-lg font-bold">New Gen Attendance</span>
            </div>
            <div className="flex gap-8 text-sm text-white/40">
              <a href="#" className="hover:text-primary transition-colors">Privacy Policy</a>
              <a href="#" className="hover:text-primary transition-colors">Terms of Service</a>
              <a href="#" className="hover:text-primary transition-colors">Contact</a>
            </div>
          </div>
          <div className="text-center text-xs text-white/20">
            © 2024 Attendance Management System. Engineered for Excellence.
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Index;
