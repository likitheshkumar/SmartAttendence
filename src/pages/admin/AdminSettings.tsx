import React, { useEffect, useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Key, Loader2, Save, Eye, EyeOff } from 'lucide-react';

const AdminSettings: React.FC = () => {
  const [secretCode, setSecretCode] = useState('');
  const [newSecretCode, setNewSecretCode] = useState('');
  const [showSecretCode, setShowSecretCode] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const { toast } = useToast();

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const { data, error } = await supabase
          .from('system_settings')
          .select('value')
          .eq('key', 'faculty_secret_code')
          .single();

        if (error) throw error;
        setSecretCode(data?.value || '');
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

    fetchSettings();
  }, []);

  const handleUpdateSecretCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSecretCode.trim()) return;

    setSaving(true);
    try {
      const { error } = await supabase
        .from('system_settings')
        .update({ value: newSecretCode })
        .eq('key', 'faculty_secret_code');

      if (error) throw error;

      setSecretCode(newSecretCode);
      setNewSecretCode('');
      toast({
        title: "Success",
        description: "Secret code updated successfully",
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

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">System Settings</h1>
          <p className="text-muted-foreground">Manage system configuration</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Key className="h-5 w-5" />
              Faculty Registration Secret Code
            </CardTitle>
            <CardDescription>
              This code is required for faculty members to register. Share it only with authorized personnel.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {loading ? (
              <div className="flex items-center justify-center py-4">
                <Loader2 className="h-6 w-6 animate-spin" />
              </div>
            ) : (
              <>
                <div className="space-y-2">
                  <Label>Current Secret Code</Label>
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1">
                      <Input
                        type={showSecretCode ? "text" : "password"}
                        value={secretCode}
                        readOnly
                        className="pr-10 font-mono"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute right-0 top-0 h-full px-3"
                        onClick={() => setShowSecretCode(!showSecretCode)}
                      >
                        {showSecretCode ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </Button>
                    </div>
                  </div>
                </div>

                <form onSubmit={handleUpdateSecretCode} className="space-y-4">
                  <div className="space-y-2">
                    <Label>New Secret Code</Label>
                    <Input
                      type="text"
                      value={newSecretCode}
                      onChange={(e) => setNewSecretCode(e.target.value)}
                      placeholder="Enter new secret code"
                      className="font-mono"
                    />
                  </div>
                  <Button type="submit" disabled={saving || !newSecretCode.trim()}>
                    {saving ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <Save className="h-4 w-4 mr-2" />
                        Update Secret Code
                      </>
                    )}
                  </Button>
                </form>
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Admin Credentials</CardTitle>
            <CardDescription>
              Default admin login credentials (for reference)
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="bg-muted p-4 rounded-lg font-mono text-sm space-y-1">
              <p><strong>Email:</strong> admin@1234</p>
              <p><strong>Password:</strong> 1234</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default AdminSettings;
