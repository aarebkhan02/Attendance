import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  BookOpen,
  Calendar,
  ClipboardCheck,
  QrCode,
  FileText,
  Settings,
  Bell,
  Clock,
  Send,
  Building,
  ScanLine
} from 'lucide-react';

export const Sidebar = ({ isOpen, onClose }) => {
  const { user } = useAuth();
  const role = user?.role;

  const adminLinks = [
    { to: '/admin', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/admin/students', label: 'Students', icon: Users },
    { to: '/admin/faculty', label: 'Faculty', icon: GraduationCap },
    { to: '/admin/academic', label: 'Academic Setup', icon: Building },
    { to: '/admin/timetable', label: 'Timetable', icon: Calendar },
    { to: '/admin/attendance', label: 'Attendance Records', icon: ClipboardCheck },
    { to: '/admin/leaves', label: 'Leave Requests', icon: Send },
    { to: '/admin/reports', label: 'Reports & Export', icon: FileText },
    { to: '/admin/settings', label: 'Settings & Audit', icon: Settings },
  ];

  const facultyLinks = [
    { to: '/faculty', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/faculty/attendance/mark', label: 'Manual Attendance', icon: ClipboardCheck },
    { to: '/faculty/attendance/qr', label: 'QR Attendance', icon: QrCode },
    { to: '/faculty/sessions', label: 'Session History', icon: Clock },
    { to: '/faculty/timetable', label: 'My Timetable', icon: Calendar },
    { to: '/faculty/reports', label: 'Subject Reports', icon: FileText },
  ];

  const studentLinks = [
    { to: '/student', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/student/scan', label: 'Scan QR Attendance', icon: ScanLine },
    { to: '/student/attendance', label: 'My Attendance', icon: ClipboardCheck },
    { to: '/student/timetable', label: 'My Timetable', icon: Calendar },
    { to: '/student/leaves', label: 'Leave Requests', icon: Send },
    { to: '/student/notifications', label: 'Notifications', icon: Bell },
  ];

  let links = [];
  if (role === 'admin') links = adminLinks;
  else if (role === 'faculty') links = facultyLinks;
  else if (role === 'student') links = studentLinks;

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-40 lg:hidden"
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-40 w-64 bg-white border-r border-slate-200 transition-transform duration-200 ease-in-out lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        } flex flex-col pt-16`}
      >
        <div className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          <p className="px-3 text-[11px] font-bold tracking-wider text-slate-400 uppercase mb-2">
            {role ? `${role.toUpperCase()} PORTAL` : 'PORTAL'}
          </p>

          {links.map((link) => {
            const Icon = link.icon;
            return (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === `/${role}`}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center px-3.5 py-2.5 rounded-lg text-sm font-semibold transition-colors duration-150 ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`
                }
              >
                <Icon className="w-5 h-5 mr-3 shrink-0" />
                <span>{link.label}</span>
              </NavLink>
            );
          })}
        </div>

        {/* User Card at bottom of sidebar */}
        <div className="p-3 border-t border-slate-200 bg-slate-50/50">
          <div className="p-2.5 rounded-lg bg-white border border-slate-200/80 text-xs text-slate-600">
            <p className="font-bold text-slate-800 truncate">
              {user?.profile?.first_name ? `${user.profile.first_name} ${user.profile.last_name || ''}` : user?.email}
            </p>
            <p className="text-[11px] text-slate-500 capitalize">{user?.role} Portal</p>
          </div>
        </div>
      </aside>
    </>
  );
};
