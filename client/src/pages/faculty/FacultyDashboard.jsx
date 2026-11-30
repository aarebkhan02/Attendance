import React, { useState, useEffect } from 'react';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { StatCard } from '../../components/common/StatCard';
import { Badge } from '../../components/common/Badge';
import {
  Calendar,
  Clock,
  BookOpen,
  QrCode,
  ClipboardCheck,
  AlertCircle,
  Play,
  ArrowRight
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';

export const FacultyDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchDashboard = async () => {
    try {
      setLoading(true);
      const res = await api.get('/api/dashboard/faculty');
      if (res.data?.success) {
        setData(res.data.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  if (loading) {
    return (
      <div className="py-20 flex justify-center items-center">
        <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const { todayClasses = [], pendingSessions = [], recentFinalized = [], subjectStats = [] } = data || {};

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-800 tracking-tight">Faculty Workspace</h1>
          <p className="text-xs text-slate-500 mt-1">
            Welcome back, Prof. {user?.profile?.first_name} {user?.profile?.last_name}. Manage today's lectures and attendance.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <Link
            to="/faculty/attendance/mark"
            className="px-3.5 py-2 text-xs font-bold rounded-lg bg-blue-600 hover:bg-blue-700 text-white flex items-center space-x-1.5 shadow-xs"
          >
            <ClipboardCheck className="w-4 h-4" />
            <span>Mark Manual Attendance</span>
          </Link>
          <Link
            to="/faculty/attendance/qr"
            className="px-3.5 py-2 text-xs font-bold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white flex items-center space-x-1.5 shadow-xs"
          >
            <QrCode className="w-4 h-4" />
            <span>Launch QR Attendance</span>
          </Link>
        </div>
      </div>

      {/* Today's Lectures */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-2">
            <Clock className="w-4 h-4 text-blue-600" />
            <h3 className="font-bold text-slate-800 text-sm">Today's Class Schedule</h3>
          </div>
          <Link to="/faculty/timetable" className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center">
            Full timetable <ArrowRight className="w-3.5 h-3.5 ml-1" />
          </Link>
        </div>

        {todayClasses.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
            No lectures scheduled on your timetable for today.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {todayClasses.map((c) => (
              <div
                key={c.id}
                className="p-4 rounded-xl border border-slate-200/80 bg-slate-50/50 hover:bg-white hover:shadow-xs transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-mono text-xs font-bold text-blue-600">{c.subject_code}</span>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-200/60 text-slate-700">
                      {c.section_name}
                    </span>
                  </div>
                  <h4 className="font-bold text-sm text-slate-800 mb-1 leading-snug">{c.subject_name}</h4>
                  <p className="text-xs text-slate-500 flex items-center space-x-1">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    <span>{c.start_time.slice(0, 5)} - {c.end_time.slice(0, 5)}</span>
                    {c.room_number && <span>• {c.room_number}</span>}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-200/60 flex items-center justify-between">
                  <span className="text-[11px] text-slate-500 font-medium">
                    Status: <strong className={c.session_status === 'COMPLETED' ? 'text-emerald-600' : 'text-amber-600'}>
                      {c.session_status || 'NOT STARTED'}
                    </strong>
                  </span>
                  <button
                    onClick={() => navigate('/faculty/attendance/mark', {
                      state: { timetableId: c.id, subjectId: c.subject_id, sectionId: c.section_id }
                    })}
                    className="px-2.5 py-1 text-xs font-bold rounded bg-blue-600 hover:bg-blue-700 text-white flex items-center space-x-1"
                  >
                    <Play className="w-3 h-3" />
                    <span>Start Class</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Two Columns: Pending Attendance Sessions & Recently Finalized */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pending Sessions */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-amber-50/40">
            <div className="flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 text-amber-600" />
              <h3 className="font-bold text-slate-800 text-sm">Active & Pending Sessions</h3>
            </div>
            <span className="text-xs font-bold text-amber-700">{pendingSessions.length} Pending</span>
          </div>

          <div className="divide-y divide-slate-100">
            {pendingSessions.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">
                All class attendance sessions are finalized and closed.
              </div>
            ) : (
              pendingSessions.map((s) => (
                <div key={s.id} className="p-3.5 flex items-center justify-between hover:bg-slate-50 transition-colors">
                  <div>
                    <p className="text-xs font-bold text-slate-800">
                      {s.subject_code} - {s.subject_name}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Date: {s.session_date} • {s.section_name} • Scanned/Marked: {s.recorded_count}/{s.total_enrolled}
                    </p>
                  </div>
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => navigate('/faculty/attendance/qr', { state: { sessionId: s.id } })}
                      className="px-2.5 py-1 text-xs font-semibold rounded bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200"
                    >
                      QR Code
                    </button>
                    <button
                      onClick={() => navigate('/faculty/attendance/mark', { state: { sessionId: s.id } })}
                      className="px-2.5 py-1 text-xs font-bold rounded bg-blue-600 text-white hover:bg-blue-700 shadow-2xs"
                    >
                      Review & Finalize
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Recently Submitted Attendance */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
            <div className="flex items-center space-x-2">
              <ClipboardCheck className="w-4 h-4 text-emerald-600" />
              <h3 className="font-bold text-slate-800 text-sm">Recently Finalized Sessions</h3>
            </div>
            <Link to="/faculty/sessions" className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center">
              All history <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </Link>
          </div>

          <div className="divide-y divide-slate-100">
            {recentFinalized.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">
                No finalized attendance sessions recorded yet.
              </div>
            ) : (
              recentFinalized.map((s) => (
                <div key={s.id} className="p-3.5 flex items-center justify-between hover:bg-slate-50 transition-colors">
                  <div>
                    <p className="text-xs font-bold text-slate-800">
                      {s.subject_code} - {s.subject_name}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {s.session_date} • {s.section_name} • Topic: "{s.topic || 'Class'}"
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-bold text-emerald-600">
                      {s.attended_count} / {s.total_marked} Attended
                    </span>
                    <Badge status="COMPLETED" className="block mt-1" />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Subject-Wise Performance Cards */}
      <div>
        <h3 className="font-bold text-slate-800 text-sm mb-3">Your Assigned Courses Performance</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {subjectStats.map((sub) => (
            <div key={`${sub.subject_id}-${sub.section_name}`} className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-xs">
              <div className="flex items-center justify-between mb-2">
                <span className="font-mono text-xs font-bold text-blue-600">{sub.subject_code}</span>
                <span className="text-xs font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                  {sub.section_name}
                </span>
              </div>
              <h4 className="font-bold text-sm text-slate-800 mb-2 truncate">{sub.subject_name}</h4>
              <div className="space-y-1 text-xs text-slate-500">
                <div className="flex justify-between">
                  <span>Conducted Classes:</span>
                  <span className="font-bold text-slate-800">{sub.total_conducted}</span>
                </div>
                <div className="flex justify-between">
                  <span>Enrolled Students:</span>
                  <span className="font-bold text-slate-800">{sub.total_students}</span>
                </div>
                <div className="flex justify-between pt-1 border-t border-slate-100">
                  <span>Average Attendance:</span>
                  <span className="font-extrabold text-blue-600">{sub.avg_attendance_percentage}%</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
