import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { NotificationProvider } from './context/NotificationContext';
import { ProtectedRoute } from './components/common/ProtectedRoute';

// Auth Pages
import { LoginPage } from './pages/auth/LoginPage';
import { StudentSignupPage } from './pages/auth/StudentSignupPage';

// Admin Pages
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { StudentsManagement } from './pages/admin/StudentsManagement';
import { FacultyManagement } from './pages/admin/FacultyManagement';
import { AcademicManagement } from './pages/admin/AcademicManagement';
import { TimetableManagement } from './pages/admin/TimetableManagement';
import { AttendanceRecordsPage } from './pages/admin/AttendanceRecordsPage';
import { AddAttendancePage } from './pages/common/AddAttendancePage';
import { LeavesManagement } from './pages/admin/LeavesManagement';
import { ReportsPage } from './pages/admin/ReportsPage';
import { SettingsPage } from './pages/admin/SettingsPage';

// Faculty Pages
import { FacultyDashboard } from './pages/faculty/FacultyDashboard';
import { MarkAttendancePage } from './pages/faculty/MarkAttendancePage';
import { QrSessionPage } from './pages/faculty/QrSessionPage';
import { FacultySessionsHistory } from './pages/faculty/FacultySessionsHistory';
import { FacultyTimetablePage } from './pages/faculty/FacultyTimetablePage';

// Student Pages
import { StudentDashboard } from './pages/student/StudentDashboard';
import { StudentScannerPage } from './pages/student/StudentScannerPage';
import { StudentAttendancePage } from './pages/student/StudentAttendancePage';
import { StudentTimetablePage } from './pages/student/StudentTimetablePage';
import { StudentLeavesPage } from './pages/student/StudentLeavesPage';
import { StudentNotificationsPage } from './pages/student/StudentNotificationsPage';

const RootRedirect = () => {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-xs font-semibold text-slate-600">Loading College Portal...</p>
        </div>
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === 'admin') return <Navigate to="/admin" replace />;
  if (user.role === 'faculty') return <Navigate to="/faculty" replace />;
  if (user.role === 'student') return <Navigate to="/student" replace />;
  return <Navigate to="/login" replace />;
};

export const App = () => {
  return (
    <AuthProvider>
      <NotificationProvider>
        <BrowserRouter>
        <Routes>
          {/* Public Auth & Registration */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/student/login" element={<LoginPage defaultRole="student" />} />
          <Route path="/signup" element={<StudentSignupPage />} />
          <Route path="/student/signup" element={<StudentSignupPage />} />
          <Route path="/" element={<RootRedirect />} />

          {/* Admin Routes */}
          <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/admin/students" element={<StudentsManagement />} />
            <Route path="/admin/faculty" element={<FacultyManagement />} />
            <Route path="/admin/academic" element={<AcademicManagement />} />
            <Route path="/admin/timetable" element={<TimetableManagement />} />
            <Route path="/admin/attendance" element={<AttendanceRecordsPage />} />
            <Route path="/admin/attendance/add" element={<AddAttendancePage />} />
            <Route path="/admin/leaves" element={<LeavesManagement />} />
            <Route path="/admin/reports" element={<ReportsPage />} />
            <Route path="/admin/settings" element={<SettingsPage />} />
          </Route>

          {/* Faculty Routes */}
          <Route element={<ProtectedRoute allowedRoles={['faculty', 'admin']} />}>
            <Route path="/faculty" element={<FacultyDashboard />} />
            <Route path="/faculty/attendance/mark" element={<MarkAttendancePage />} />
            <Route path="/faculty/attendance/qr" element={<QrSessionPage />} />
            <Route path="/faculty/sessions" element={<FacultySessionsHistory />} />
            <Route path="/faculty/timetable" element={<FacultyTimetablePage />} />
            <Route path="/faculty/reports" element={<ReportsPage />} />
          </Route>

          {/* Student Routes */}
          <Route element={<ProtectedRoute allowedRoles={['student']} />}>
            <Route path="/student" element={<StudentDashboard />} />
            <Route path="/student/scan" element={<StudentScannerPage />} />
            <Route path="/student/attendance" element={<StudentAttendancePage />} />
            <Route path="/student/timetable" element={<StudentTimetablePage />} />
            <Route path="/student/leaves" element={<StudentLeavesPage />} />
            <Route path="/student/notifications" element={<StudentNotificationsPage />} />
          </Route>

          {/* Catch-all */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        </BrowserRouter>
      </NotificationProvider>
    </AuthProvider>
  );
};

export default App;
