import React from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import AttendanceExport from '@/components/admin/AttendanceExport';

const AttendanceExportPage: React.FC = () => {
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Export Attendance Data</h1>
          <p className="text-muted-foreground">
            Generate Excel reports with subject-wise attendance percentages and color-coded overall averages
          </p>
        </div>
        
        <AttendanceExport />
      </div>
    </DashboardLayout>
  );
};

export default AttendanceExportPage;
