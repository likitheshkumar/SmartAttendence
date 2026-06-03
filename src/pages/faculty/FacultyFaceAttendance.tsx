import React, { useRef, useState, useEffect, useCallback } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Camera, CameraOff, UserCheck, UserX, Loader2, RefreshCw, Server, Upload } from 'lucide-react';
import { format } from 'date-fns';

interface RecognizedStudent {
  id: string;
  name: string;
  roll_number: string;
  confidence: number;
  marked: boolean;
  present: boolean; // matched from server
}

interface ServerResponseResult {
  roll_no: string | null;
  present: boolean;
  confidence: number;
}

interface ServerResponse {
  faces_detected: number;
  results: ServerResponseResult[];
  error?: string;
}

const FacultyFaceAttendance: React.FC = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [selectedSubject, setSelectedSubject] = useState<string>('');
  const [serverUrl, setServerUrl] = useState<string>('');
  const [recognizedStudents, setRecognizedStudents] = useState<RecognizedStudent[]>([]);
  const [stream, setStream] = useState<MediaStream | null>(null);

  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch subjects from timetable
  const { data: subjects = [] } = useQuery({
    queryKey: ['faculty-subjects'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('timetable')
        .select('subject')
        .order('subject');
      if (error) throw error;
      const uniqueSubjects = [...new Set(data?.map((t) => t.subject) || [])];
      return uniqueSubjects;
    },
  });

  // Fetch all students to map roll numbers from server
  const { data: allStudents = [] } = useQuery({
    queryKey: ['all-students-list'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('students')
        .select('id, name, roll_number');
      if (error) throw error;
      return data || [];
    },
  });

  // Fetch faculty record
  const { data: faculty } = useQuery({
    queryKey: ['faculty-record', user?.id],
    queryFn: async () => {
      if (!user?.id) return null;
      const { data, error } = await supabase
        .from('faculty')
        .select('id')
        .eq('user_id', user.id)
        .single();
      if (error) return null;
      return data;
    },
    enabled: !!user?.id,
  });

  // Mark attendance mutation
  const markAttendanceMutation = useMutation({
    mutationFn: async ({ studentId, status }: { studentId: string; status: string }) => {
      const today = format(new Date(), 'yyyy-MM-dd');

      // Check if already marked
      const { data: existing } = await supabase
        .from('attendance')
        .select('id')
        .eq('student_id', studentId)
        .eq('date', today)
        .eq('subject', selectedSubject)
        .single();

      if (existing) {
        // Update if exists (optional, or throw error)
        // For now, let's allow updating to correct mistakes
        const { error } = await supabase
          .from('attendance')
          .update({ status, marked_by: faculty?.id })
          .eq('id', existing.id);
        if (error) throw error;
        return;
      }

      const { error } = await supabase.from('attendance').insert({
        student_id: studentId,
        date: today,
        status,
        subject: selectedSubject,
        marked_by: faculty?.id,
      });

      if (error) throw error;
    },
    onSuccess: (_, variables) => {
      setRecognizedStudents((prev) =>
        prev.map((s) => (s.id === variables.studentId ? { ...s, marked: true } : s))
      );
      queryClient.invalidateQueries({ queryKey: ['attendance'] });
      toast({ title: 'Success', description: 'Attendance marked successfully' });
    },
    onError: (error: Error) => {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    },
  });

  // Start camera
  const startCamera = useCallback(async () => {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error("Browser blocks camera on insecure connection. Use HTTPS or Localhost.");
      }

      // Relaxed constraints for debugging
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: true, // Try simplest constraint first primarily to avoid OverconstrainedError
      });
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
        await videoRef.current.play();
      }
      setStream(mediaStream);
      setIsStreaming(true);
    } catch (error: any) {
      console.error('Camera error:', error);
      toast({
        title: 'Camera Error',
        description: `Unable to access camera: ${error.name} - ${error.message}`,
        variant: 'destructive',
      });
    }
  }, [toast]);

  // Stop camera
  const stopCamera = useCallback(() => {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      setStream(null);
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsStreaming(false);
  }, [stream]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [stream]);

  // Check for Secure Context (HTTPS)
  const [isSecure, setIsSecure] = useState(true);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.isSecureContext === false) {
      setIsSecure(false);
      toast({
        title: "Insecure Connection",
        description: "Camera requires HTTPS. Please use the Ngrok URL.",
        variant: "destructive",
        duration: 10000,
      });
    }
  }, [toast]);

  const processAttendanceImage = async (blob: Blob) => {
    // serverUrl is now optional. If empty, it uses the relative path (proxy/unified server)
    const baseUrl = serverUrl ? serverUrl.replace(/\/$/, "") : "";

    setIsProcessing(true);

    const formData = new FormData();
    formData.append('image', blob, 'capture.jpg');

    try {
      const response = await fetch(`${baseUrl}/attendance`, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const text = await response.text();
        try {
          const err = JSON.parse(text);
          throw new Error(err.error || `Server Error: ${response.status}`);
        } catch (e: any) {
          throw new Error(`Server Error (${response.status}): ${text.slice(0, 100)}...`);
        }
      }

      const data = await response.json();

      if (data.status === 'success' && data.matches) {
        const recognized: RecognizedStudent[] = [];

        // Map server matches to local students
        data.matches.forEach((res: any) => {
          // Server returns: { roll_no, confidence, distance, ... }
          // We need to match this roll_no to our "allStudents" list to get the ID and Name
          const student = allStudents.find(s => s.roll_number === res.roll_no);

          if (student) {
            // Avoid duplicates
            if (!recognized.find(r => r.id === student.id)) {
              recognized.push({
                id: student.id,
                name: student.name,
                roll_number: student.roll_number,
                confidence: Math.round(res.confidence * 100), // Server returns 0.xx, we display %
                marked: false,
                present: true
              });
            }
          } else {
            console.warn(`Recognized roll_no ${res.roll_no} not found in local DB.`);
          }
        });

        if (recognized.length > 0) {
          setRecognizedStudents(recognized);
          toast({
            title: "Faces Detected",
            description: `Found ${recognized.length} registered student(s).`
          });
        } else {
          toast({
            title: "No Linked Students Found",
            description: "Faces detected by server, but roll numbers don't match local database.",
            variant: "destructive"
          });
          setRecognizedStudents([]);
        }
      } else if (data.status === 'no_faces') {
        toast({
          title: "No Faces Detected",
          description: "Please ensure students are facing the camera.",
        });
        setRecognizedStudents([]);
      } else {
        setRecognizedStudents([]);
      }

    } catch (error: any) {
      console.error('API Error:', error);
      toast({
        title: 'Recognition Error',
        description: error.message || 'Failed to recognize faces.',
        variant: 'destructive',
      });
    } finally {
      setIsProcessing(false);
    }
  };

  // Capture frame and send to server
  const captureAndSend = async () => {
    if (!videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;

    // Set canvas dimensions to match video
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    }

    // Convert to blob
    canvas.toBlob(async (blob) => {
      if (!blob) return;
      await processAttendanceImage(blob);
    }, 'image/jpeg', 0.95);
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      processAttendanceImage(file);
    }
    // Reset input value to allow selecting same file again
    event.target.value = '';
  };

  const markAllPresent = () => {
    recognizedStudents
      .filter((s) => !s.marked)
      .forEach((student) => {
        markAttendanceMutation.mutate({ studentId: student.id, status: 'present' });
      });
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Camera className="h-6 w-6" />
              Face Recognition Attendance
            </h1>
            <p className="text-muted-foreground">Mark attendance using Python-powered Face Recognition</p>
          </div>

          {/* Server URL Input */}
          <div className="flex items-end gap-2 max-w-md w-full">
            <div className="grid w-full items-center gap-1.5">
              <Label htmlFor="server-url">Server URL (Ngrok)</Label>
              <div className="relative">
                <Server className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  id="server-url"
                  placeholder="Leave empty if using Ngrok/Unified Server"
                  value={serverUrl}
                  onChange={(e) => setServerUrl(e.target.value)}
                  className="pl-9"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Camera Section */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle>Camera Feed</CardTitle>
                <CardDescription>
                  Ensure the Face Recognition Server is running locally
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex flex-wrap gap-4">
                  <Select value={selectedSubject} onValueChange={setSelectedSubject}>
                    <SelectTrigger className="w-64">
                      <SelectValue placeholder="Select subject" />
                    </SelectTrigger>
                    <SelectContent>
                      {subjects.map((subject) => (
                        <SelectItem key={subject} value={subject}>
                          {subject}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  {!isStreaming ? (
                    <Button onClick={startCamera}>
                      <Camera className="h-4 w-4 mr-2" />
                      Start Camera
                    </Button>
                  ) : (
                    <Button variant="destructive" onClick={stopCamera}>
                      <CameraOff className="h-4 w-4 mr-2" />
                      Stop Camera
                    </Button>
                  )}

                  {isStreaming && (
                    <Button onClick={captureAndSend} disabled={isProcessing || !serverUrl || !selectedSubject}>
                      {isProcessing ? (
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      ) : (
                        <RefreshCw className="h-4 w-4 mr-2" />
                      )}
                      Detect Faces
                    </Button>
                  )}

                  <div className="flex items-center gap-2">
                    <input
                      type="file"
                      id="manual-upload"
                      className="hidden"
                      accept="image/*"
                      onChange={handleFileUpload}
                      disabled={isProcessing || !serverUrl || !selectedSubject}
                    />
                    <Button
                      variant="outline"
                      disabled={isProcessing || !serverUrl || !selectedSubject}
                      onClick={() => document.getElementById('manual-upload')?.click()}
                    >
                      <Upload className="h-4 w-4 mr-2" />
                      Upload Photo
                    </Button>
                  </div>
                </div>

                <div className="relative bg-muted rounded-lg overflow-hidden aspect-video">
                  <video
                    ref={videoRef}
                    className="w-full h-full object-cover"
                    muted
                    playsInline
                  />
                  <canvas
                    ref={canvasRef}
                    className="absolute inset-0 w-full h-full hidden" // Hidden canvas for capture
                  />
                  {!isStreaming && (
                    <div className="absolute inset-0 flex items-center justify-center text-muted-foreground">
                      <div className="text-center">
                        <Camera className="h-16 w-16 mx-auto mb-2 opacity-50" />
                        <p>Camera is off</p>
                        <p className="text-sm">Select a subject and start camera to begin</p>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Recognized Students */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Recognized Students</CardTitle>
                  <CardDescription>{recognizedStudents.length} students detected</CardDescription>
                </div>
                {recognizedStudents.filter((s) => !s.marked).length > 0 && (
                  <Button size="sm" onClick={markAllPresent}>
                    <UserCheck className="h-4 w-4 mr-1" />
                    Mark All
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent>
              {recognizedStudents.length > 0 ? (
                <div className="space-y-3">
                  {recognizedStudents.map((student) => (
                    <div
                      key={student.id}
                      className="flex items-center justify-between p-3 bg-muted rounded-lg border border-border"
                    >
                      <div>
                        <p className="font-medium text-sm">{student.name}</p>
                        <p className="text-xs text-muted-foreground">{student.roll_number}</p>
                        <Badge variant="outline" className="mt-1 text-[10px] h-5">
                          {student.confidence}% Match
                        </Badge>
                      </div>
                      {student.marked ? (
                        <Badge variant="default" className="bg-success">
                          <UserCheck className="h-3 w-3 mr-1" />
                          Marked
                        </Badge>
                      ) : (
                        <div className="flex gap-1">
                          <Button
                            size="sm"
                            variant="default"
                            className="h-8 w-8 p-0"
                            onClick={() =>
                              markAttendanceMutation.mutate({
                                studentId: student.id,
                                status: 'present',
                              })
                            }
                            disabled={markAttendanceMutation.isPending}
                          >
                            <UserCheck className="h-4 w-4" />
                          </Button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center text-muted-foreground py-8">
                  <UserX className="h-12 w-12 mx-auto mb-2 opacity-50" />
                  <p>No students recognized yet</p>
                  <p className="text-sm">Capture image to detect</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Instructions */}
        <Card>
          <CardHeader>
            <CardTitle>Instructions</CardTitle>
          </CardHeader>
          <CardContent>
            <ol className="list-decimal list-inside space-y-2 text-muted-foreground">
              <li>Start the Python Server script locally (and use Ngrok to expose it).</li>
              <li>Enter the Ngrok URL in the input field above.</li>
              <li>Select the subject and click "Start Camera".</li>
              <li>Click "Detect Faces" to send the current frame to the server.</li>
              <li>Review recognized students and mark their attendance.</li>
            </ol>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default FacultyFaceAttendance;
