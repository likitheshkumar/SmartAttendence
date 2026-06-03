import React, { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Loader2, Video, ExternalLink, Check } from 'lucide-react';

interface Course {
  id: string;
  title: string;
  description: string | null;
  video_url: string | null;
  isEnrolled: boolean;
}

const StudentCourses: React.FC = () => {
  const { user } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [studentId, setStudentId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [enrolling, setEnrolling] = useState<string | null>(null);

  const [activeVideo, setActiveVideo] = useState<string | null>(null);
  const { toast } = useToast();

  const getYouTubeId = (url: string) => {
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
    const match = url.match(regExp);
    return (match && match[2].length === 11) ? match[2] : null;
  };

  useEffect(() => {
    const fetchCourses = async () => {
      if (!user?.id) return;

      try {
        // Get student ID
        const { data: studentData } = await supabase
          .from('students')
          .select('id')
          .eq('user_id', user.id)
          .single();

        if (!studentData) {
          setLoading(false);
          return;
        }

        setStudentId(studentData.id);

        // Get all courses
        const { data: coursesData, error: coursesError } = await supabase
          .from('skill_courses')
          .select('*')
          .order('created_at', { ascending: false });

        if (coursesError) throw coursesError;

        // Get enrolled courses
        const { data: enrollmentsData } = await supabase
          .from('enrollments')
          .select('course_id')
          .eq('student_id', studentData.id);

        const enrolledIds = new Set(enrollmentsData?.map((e) => e.course_id) || []);

        setCourses(
          (coursesData || []).map((c) => ({
            ...c,
            isEnrolled: enrolledIds.has(c.id),
          }))
        );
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

    fetchCourses();
  }, [user?.id]);

  const handleEnroll = async (courseId: string) => {
    if (!studentId) return;

    setEnrolling(courseId);
    try {
      const { error } = await supabase.from('enrollments').insert({
        student_id: studentId,
        course_id: courseId,
      });

      if (error) throw error;

      setCourses(courses.map((c) =>
        c.id === courseId ? { ...c, isEnrolled: true } : c
      ));

      toast({
        title: "Success",
        description: "Successfully enrolled in course",
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setEnrolling(null);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Skill Development Courses</h1>
          <p className="text-muted-foreground">Explore and enroll in courses</p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : courses.length === 0 ? (
          <Card>
            <CardContent className="text-center py-8 text-muted-foreground">
              No courses available
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-start">
            {courses.map((course) => (
              <Card key={course.id} className="animate-slide-up overflow-hidden group hover:shadow-md transition-shadow">
                <div className="aspect-video w-full bg-muted relative overflow-hidden">
                  {course.video_url && getYouTubeId(course.video_url) ? (
                    <img
                      src={`https://img.youtube.com/vi/${getYouTubeId(course.video_url)}/maxresdefault.jpg`}
                      alt={course.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center">
                      <Video className="h-10 w-10 text-primary/40" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-black/10 group-hover:bg-transparent transition-colors" />
                </div>
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between">
                    <CardTitle className="text-lg line-clamp-1">{course.title}</CardTitle>
                    {course.isEnrolled && (
                      <Badge className="bg-success text-success-foreground shrink-0">
                        <Check className="h-3 w-3 mr-1" />
                        Enrolled
                      </Badge>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-sm text-muted-foreground line-clamp-2 min-h-[2.5rem]">
                    {course.description || 'No description available for this course.'}
                  </p>
                  <div className="space-y-4">
                    <div className="flex items-center gap-2">
                      {course.video_url && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="p-0 h-auto text-primary hover:text-primary/80"
                          onClick={() => setActiveVideo(activeVideo === course.id ? null : course.id)}
                        >
                          <Video className="h-4 w-4 mr-1" />
                          {activeVideo === course.id ? "Close Video" : "Watch Video"}
                        </Button>
                      )}
                      {!course.isEnrolled && (
                        <Button
                          size="sm"
                          onClick={() => handleEnroll(course.id)}
                          disabled={enrolling === course.id}
                        >
                          {enrolling === course.id ? (
                            <>
                              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                              Enrolling...
                            </>
                          ) : (
                            'Enroll Now'
                          )}
                        </Button>
                      )}
                    </div>

                    {activeVideo === course.id && course.video_url && (
                      <div className="aspect-video w-full overflow-hidden rounded-md border bg-black">
                        {getYouTubeId(course.video_url) ? (
                          <iframe
                            width="100%"
                            height="100%"
                            src={`https://www.youtube.com/embed/${getYouTubeId(course.video_url)}?autoplay=1`}
                            title="YouTube video player"
                            frameBorder="0"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                            allowFullScreen
                          ></iframe>
                        ) : (
                          <div className="flex h-full items-center justify-center text-white text-sm p-4 text-center">
                            Could not load player. <a href={course.video_url} target="_blank" rel="noopener noreferrer" className="ml-1 underline">Open in YouTube</a>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default StudentCourses;
