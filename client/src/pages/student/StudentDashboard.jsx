import React, { useState, useEffect } from 'react';
import api from '../../api/client';
import { StatCard } from '../../components/common/StatCard';
import { RecoveryCalculatorCard } from '../../components/common/RecoveryCalculatorCard';
import { ErrorState, EmptyState, PageSkeleton } from '../../components/common/Feedback';
import {
  Percent,
  CheckCircle,
  XCircle,
  ScanLine,
  Calendar,
  Clock,
  AlertTriangle,
  ArrowRight,
  BookOpen
} from 'lucide-react';
import { Link } from 'react-router-dom';

export const StudentDashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDashboard = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await api.get('/api/dashboard/student');
      if (res.data?.success) {
        setData(res.data.data);
      } else {
        setError('Unable to load student dashboard.');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load student dashboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  if (loading) {
    return <PageSkeleton cards={4} rows={3} />;
  }

  if (error || !data) {
    return <ErrorState title="Error loading Student Portal" message={error} onRetry={fetchDashboard} />;
  }

  const { student, overall, subjects = [], todayTimetable = [], lowAttendanceAlerts = [] } = data;
  const minThreshold = overall?.minThresholdPercentage || 75;

  return (
    <div className="space-y-6">
      {/* Welcome & Quick Scanner Banner */}
      <div className="bg-blue-600 rounded-2xl p-5 sm:p-6 text-white shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4 border border-blue-500">
        <div className="min-w-0">
          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-white/15 text-white inline-block mb-2">
            Roll: {student?.rollNumber} • {student?.sectionName}
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Hello, {student?.firstName}!
          </h1>
          <p className="text-xs sm:text-sm text-blue-100 mt-1 max-w-lg leading-relaxed">
            Track your semester attendance in real time, monitor eligibility, and check in with QR codes.
          </p>
        </div>

        <Link
          to="/student/scan"
          className="min-h-[44px] px-5 py-2.5 rounded-xl bg-white text-blue-700 hover:bg-blue-50 font-bold text-sm inline-flex items-center justify-center gap-2 shadow-sm transition-colors shrink-0 w-full md:w-auto"
        >
          <ScanLine className="w-5 h-5 text-blue-600 shrink-0" />
          <span>Open QR Scanner</span>
        </Link>
      </div>

      {/* Critical Alert if Below Threshold */}
      {lowAttendanceAlerts.length > 0 && (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="text-xs sm:text-sm text-amber-950 leading-relaxed">
            <p className="font-bold">Low Attendance Warning</p>
            <p className="text-xs mt-0.5 text-amber-900">
              You are below the mandatory <strong>{minThreshold}%</strong> attendance in{' '}
              <strong>{lowAttendanceAlerts.map((s) => s.code).join(', ')}</strong>. Review the recovery calculator below.
            </p>
          </div>
        </div>
      )}

      {/* High-Level Overview Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Overall Attendance"
          value={`${overall?.percentage ?? 100}%`}
          icon={Percent}
          color={(overall?.percentage ?? 100) >= minThreshold ? 'emerald' : 'rose'}
          subtitle={`Min Threshold: ${minThreshold}%`}
        />
        <StatCard
          title="Classes Attended"
          value={overall?.attended || 0}
          icon={CheckCircle}
          color="blue"
          subtitle={`Out of ${overall?.totalConducted || 0} conducted`}
        />
        <StatCard
          title="Total Absences"
          value={overall?.absentCount || 0}
          icon={XCircle}
          color="rose"
          subtitle="Unattended lectures"
        />
        <StatCard
          title="Conducted Lectures"
          value={overall?.totalConducted || 0}
          icon={BookOpen}
          color="indigo"
          subtitle="Excludes cancelled classes"
        />
      </div>

      {/* Attendance Recovery Calculator Card */}
      <RecoveryCalculatorCard
        percentage={overall?.percentage ?? 100}
        minThreshold={minThreshold}
        classesNeeded={overall?.classesNeededToReachThreshold || 0}
        classesCanMiss={overall?.classesCanAffordToMiss || 0}
        totalConducted={overall?.totalConducted || 0}
        attended={overall?.attended || 0}
      />

      {/* Subject-Wise Breakdown Cards */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h2 className="font-bold text-slate-900 text-base">Course-Wise Attendance</h2>
            <p className="text-xs text-slate-500">Subject-wise tracking and recovery calculations</p>
          </div>
          <Link to="/student/attendance" className="text-xs font-bold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1">
            <span>Detailed log</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {subjects.length === 0 ? (
          <div className="ui-card">
            <EmptyState icon={BookOpen} title="No enrolled subjects" description="Your enrolled courses for the active semester will appear here." />
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {subjects.map((sub) => {
              const isDefaulter = sub.isDefaulter;
              return (
                <div
                  key={sub.subjectId}
                  className="ui-card p-4 sm:p-5 flex flex-col justify-between hover:shadow-card-hover transition-shadow"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="font-mono text-xs font-bold text-blue-600">{sub.code}</span>
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                        {sub.credits} Credits
                      </span>
                    </div>

                    <h3 className="font-bold text-sm text-slate-900 mb-3 leading-snug line-clamp-1" title={sub.name}>
                      {sub.name}
                    </h3>

                    {/* Progress Bar */}
                    <div className="space-y-1.5 mb-3">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-500 font-medium">Attendance</span>
                        <span className={`font-extrabold tabular-nums ${isDefaulter ? 'text-rose-600' : 'text-emerald-600'}`}>
                          {sub.percentage}%
                        </span>
                      </div>
                      <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            isDefaulter ? 'bg-rose-500' : 'bg-blue-600'
                          }`}
                          style={{ width: `${Math.min(100, sub.percentage)}%` }}
                        />
                      </div>
                    </div>

                    {/* Counts Breakdown */}
                    <div className="grid grid-cols-4 gap-1 text-center text-[11px] bg-slate-50 p-2 rounded-xl border border-slate-100">
                      <div>
                        <p className="text-slate-500 font-medium text-[10px]">Held</p>
                        <p className="font-bold text-slate-800 tabular-nums">{sub.totalConducted}</p>
                      </div>
                      <div>
                        <p className="text-emerald-600 font-medium text-[10px]">Present</p>
                        <p className="font-bold text-emerald-700 tabular-nums">{sub.attended}</p>
                      </div>
                      <div>
                        <p className="text-rose-600 font-medium text-[10px]">Absent</p>
                        <p className="font-bold text-rose-700 tabular-nums">{sub.absentCount}</p>
                      </div>
                      <div>
                        <p className="text-amber-600 font-medium text-[10px]">Late</p>
                        <p className="font-bold text-amber-700 tabular-nums">{sub.lateCount}</p>
                      </div>
                    </div>
                  </div>

                  {/* Consecutive Recovery Note */}
                  <div className="mt-3 pt-2.5 border-t border-slate-100 text-xs">
                    {isDefaulter ? (
                      <span className="font-semibold text-amber-700 flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        <span>Attend {sub.classesNeededToReachThreshold} class{sub.classesNeededToReachThreshold === 1 ? '' : 'es'} to reach {minThreshold}%</span>
                      </span>
                    ) : (
                      <span className="font-medium text-emerald-700 flex items-center gap-1.5">
                        <CheckCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>Buffer: {sub.classesCanAffordToMiss} class{sub.classesCanAffordToMiss === 1 ? '' : 'es'}</span>
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Today's Schedule */}
      <div className="ui-card p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-blue-600 shrink-0" />
            <h2 className="font-bold text-slate-900 text-sm sm:text-base">Today's Class Schedule</h2>
          </div>
          <Link to="/student/timetable" className="text-xs font-bold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1 shrink-0">
            <span>Full timetable</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {todayTimetable.length === 0 ? (
          <EmptyState icon={Calendar} title="No classes today" description="No lectures are scheduled on today's timetable." />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {todayTimetable.map((slot) => (
              <div key={slot.id} className="p-3.5 rounded-xl border border-slate-200/70 bg-slate-50/70">
                <div className="flex justify-between items-start gap-2">
                  <span className="font-mono text-xs font-bold text-blue-600">{slot.subject_code}</span>
                  <span className="text-[11px] font-semibold text-slate-500">{slot.room_number || 'Room TBD'}</span>
                </div>
                <h3 className="font-bold text-xs sm:text-sm text-slate-900 mt-1">{slot.subject_name}</h3>
                <p className="text-xs text-slate-500 mt-2 flex flex-wrap items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>{slot.start_time.slice(0, 5)} - {slot.end_time.slice(0, 5)}</span>
                  <span>• Prof. {slot.faculty_last_name}</span>
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
