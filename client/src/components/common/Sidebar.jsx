import React, { useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  Calendar,
  ClipboardCheck,
  CheckSquare,
  QrCode,
  FileText,
  Settings,
  Bell,
  Clock,
  Send,
  Building,
  ScanLine,
  X
} from 'lucide-react';

export const Sidebar = ({ isOpen, onClose }) => {
  const { user } = useAuth();
  const role = user?.role;

  // Prevent background body scroll and support Escape key when mobile drawer is open
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  const adminLinks = [
    { to: '/admin', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/admin/students', label: 'Students', icon: Users },
    { to: '/admin/faculty', label: 'Faculty', icon: GraduationCap },
    { to: '/admin/academic', label: 'Academic Setup', icon: Building },
    { to: '/admin/timetable', label: 'Timetable', icon: Calendar },
    { to: '/admin/attendance/add', label: 'Add Attendance', icon: CheckSquare },
    { to: '/admin/attendance', label: 'Attendance Records', icon: ClipboardCheck },
    { to: '/admin/leaves', label: 'Leave Requests', icon: Send },
    { to: '/admin/reports', label: 'Reports & Export', icon: FileText },
    { to: '/admin/settings', label: 'Settings & Audit', icon: Settings },
  ];

  const facultyLinks = [
    { to: '/faculty', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/faculty/attendance/mark', label: 'Add Attendance', icon: CheckSquare },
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

  const displayName = user?.profile?.first_name
    ? `${user.profile.first_name} ${user.profile.last_name || ''}`.trim()
    : user?.email;

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          onClick={onClose}
          aria-hidden="true"
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-40 lg:hidden"
        />
      )}

      {/* Sidebar Drawer (Mobile) & Fixed Rail (Desktop) */}
      <aside
        aria-label="Primary Navigation"
        className={`fixed top-0 bottom-0 left-0 z-50 lg:z-20 w-72 lg:w-64 bg-white border-r border-slate-200/90 transition-transform duration-200 ease-out lg:translate-x-0 ${
          isOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
        } flex flex-col lg:pt-16`}
      >
        {/* Mobile Drawer Header */}
        <div className="h-16 px-4 border-b border-slate-100 flex items-center justify-between lg:hidden shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center text-white font-extrabold text-base shadow-sm">
              CA
            </div>
            <div>
              <span className="font-bold text-slate-900 text-sm leading-none block">College Attendance</span>
              <span className="text-[11px] font-medium text-slate-500 capitalize">{role || 'User'} Portal</span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          <p className="px-3 text-[11px] font-bold tracking-wider text-slate-400 uppercase mb-2.5">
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
                  `flex items-center min-h-[44px] px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors duration-150 ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
                  }`
                }
              >
                <Icon className="w-[18px] h-[18px] mr-3 shrink-0" />
                <span className="truncate">{link.label}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* User Card at bottom of sidebar */}
        <div className="p-3 border-t border-slate-200/80 bg-slate-50/70 shrink-0">
          <div className="p-3 rounded-xl bg-white border border-slate-200/80 text-xs text-slate-600">
            <p className="font-bold text-slate-800 truncate">{displayName}</p>
            <p className="text-[11px] text-slate-500 capitalize mt-0.5">{user?.role} Portal</p>
          </div>
        </div>
      </aside>
    </>
  );
};
