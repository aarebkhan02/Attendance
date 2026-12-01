import React, { useState, useEffect } from 'react';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { Badge } from '../../components/common/Badge';
import { PageHeader } from '../../components/common/PageHeader';
import { ErrorState, EmptyState, PageSkeleton } from '../../components/common/Feedback';
import {
  Clock,
  QrCode,
  ClipboardCheck,
  AlertCircle,
  Play,
  ArrowRight,
  Calendar,
  BookOpen
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';

export const FacultyDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDashboard = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await api.get('/api/dashboard/faculty');
      if (res.data?.success) {
        setData(res.data.data);
      } else {
        setError('Unable to load faculty workspace.');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load faculty dashboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  if (loading) {
    return <PageSkeleton cards={3} rows={4} />;
  }

  if (error) {
    return <ErrorState title="Error loading Faculty Workspace" message={error} onRetry={fetchDashboard} />;
  }

  const { todayClasses = [], pendingSessions = [], recentFinalized = [], subjectStats = [] } = data || {};

  return (
    <div className="space-y-6">
      <PageHeader
        title="Faculty Workspace"
        subtitle={`Welcome back, Prof. ${user?.profile?.first_name || ''} ${user?.profile?.last_name || ''}. Manage today's lectures and attendance.`}
        actions={
          <>
            <Link to="/faculty/attendance/mark" className="ui-btn-primary w-full sm:w-auto">
              <ClipboardCheck className="w-4 h-4" />
              <span>Mark Manual Attendance</span>
            </Link>
            <Link
              to="/faculty/attendance/qr"
              className="inline-flex items-center justify-center gap-2 min-h-[40px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-sm transition-colors w-full sm:w-auto"
            >
              <QrCode className="w-4 h-4" />
              <span>Launch QR Attendance</span>
            </Link>
          </>
        }
      />

      {/* Today's Lectures */}
      <div className="ui-card p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-blue-600 shrink-0" />
            <h2 className="font-bold text-slate-900 text-sm sm:text-base">Today's Class Schedule</h2>
          </div>
          <Link to="/faculty/timetable" className="text-xs font-semibold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1 shrink-0">
            <span>Full timetable</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {todayClasses.length === 0 ? (
          <div className="bg-slate-50/70 rounded-xl border border-dashed border-slate-200">
            <EmptyState icon={Calendar} title="No lectures today" description="You have no scheduled classes on today's timetable." />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {todayClasses.map((c) => (
              <div
                key={c.id}
                className="p-4 rounded-xl border border-slate-200/80 bg-slate-50/50 hover:bg-white hover:shadow-card transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="font-mono text-xs font-bold text-blue-600">{c.subject_code}</span>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-200/70 text-slate-700">
                      {c.section_name}
                    </span>
                  </div>
                  <h3 className="font-bold text-sm text-slate-900 mb-1.5 leading-snug">{c.subject_name}</h3>
                  <p className="text-xs text-slate-500 flex flex-wrap items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>{c.start_time.slice(0, 5)} - {c.end_time.slice(0, 5)}</span>
                    {c.room_number && <span>• {c.room_number}</span>}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-200/70 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-500 font-medium">
                    Status:{' '}
                    <strong className={c.session_status === 'COMPLETED' ? 'text-emerald-600' : 'text-amber-600'}>
                      {c.session_status || 'NOT STARTED'}
                    </strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => navigate('/faculty/attendance/mark', {
                      state: { timetableId: c.id, subjectId: c.subject_id, sectionId: c.section_id }
                    })}
                    className="inline-flex items-center gap-1.5 min-h-[34px] px-3 py-1.5 text-xs font-bold rounded-lg bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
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
        <div className="ui-card overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between gap-2 bg-amber-50/50">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
              <h2 className="font-bold text-slate-900 text-sm">Active & Pending Sessions</h2>
            </div>
            <span className="text-xs font-bold text-amber-700 shrink-0">{pendingSessions.length} Pending</span>
          </div>

          <div className="divide-y divide-slate-100">
            {pendingSessions.length === 0 ? (
              <EmptyState icon={ClipboardCheck} title="All sessions finalized" description="No pending attendance sessions waiting for review." />
            ) : (
              pendingSessions.map((s) => (
                <div key={s.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors">
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-bold text-slate-900">
                      {s.subject_code} - {s.subject_name}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {s.session_date} • {s.section_name} • Marked: {s.recorded_count}/{s.total_enrolled}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => navigate('/faculty/attendance/qr', { state: { sessionId: s.id } })}
                      className="min-h-[36px] px-3 py-1.5 text-xs font-semibold rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200 cursor-pointer"
                    >
                      QR Code
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('/faculty/attendance/mark', { state: { sessionId: s.id } })}
                      className="min-h-[36px] px-3 py-1.5 text-xs font-bold rounded-lg bg-blue-600 text-white hover:bg-blue-700 cursor-pointer"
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
        <div className="ui-card overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between gap-2 bg-slate-50/60">
            <div className="flex items-center gap-2">
              <ClipboardCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <h2 className="font-bold text-slate-900 text-sm">Recently Finalized Sessions</h2>
            </div>
            <Link to="/faculty/sessions" className="text-xs font-semibold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1 shrink-0">
              <span>All history</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-slate-100">
            {recentFinalized.length === 0 ? (
              <EmptyState icon={Clock} title="No finalized sessions" description="Completed sessions will appear here." />
            ) : (
              recentFinalized.map((s) => (
                <div key={s.id} className="p-4 flex items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors">
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                      {s.subject_code} - {s.subject_name}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5 truncate">
                      {s.session_date} • {s.section_name} • "{s.topic || 'Class'}"
                    </p>
                  </div>
                  <div className="text-right shrink-0 space-y-1">
                    <span className="text-xs font-bold text-emerald-600 block tabular-nums">
                      {s.attended_count} / {s.total_marked} Attended
                    </span>
                    <Badge status="COMPLETED" />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Subject-Wise Performance Cards */}
      <div>
        <h2 className="font-bold text-slate-900 text-sm sm:text-base mb-3">Assigned Courses Performance</h2>
        {subjectStats.length === 0 ? (
          <div className="ui-card">
            <EmptyState icon={BookOpen} title="No assigned courses" description="Course assignments will appear here once configured by an administrator." />
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {subjectStats.map((sub) => (
              <div key={`${sub.subject_id}-${sub.section_name}`} className="ui-card p-4 sm:p-5">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="font-mono text-xs font-bold text-blue-600">{sub.subject_code}</span>
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                    {sub.section_name}
                  </span>
                </div>
                <h3 className="font-bold text-sm text-slate-900 mb-3 truncate" title={sub.subject_name}>
                  {sub.subject_name}
                </h3>
                <div className="space-y-1.5 text-xs text-slate-500">
                  <div className="flex justify-between">
                    <span>Conducted Classes</span>
                    <span className="font-bold text-slate-800 tabular-nums">{sub.total_conducted}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Enrolled Students</span>
                    <span className="font-bold text-slate-800 tabular-nums">{sub.total_students}</span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-slate-100">
                    <span>Average Attendance</span>
                    <span className="font-extrabold text-blue-600 tabular-nums">{sub.avg_attendance_percentage}%</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
