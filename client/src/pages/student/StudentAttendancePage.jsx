import React, { useState, useEffect } from 'react';
import api from '../../api/client';
import { Badge } from '../../components/common/Badge';
import { RecoveryCalculatorCard } from '../../components/common/RecoveryCalculatorCard';
import { PageHeader } from '../../components/common/PageHeader';
import { ErrorState, EmptyState, PageSkeleton } from '../../components/common/Feedback';
import { BookOpen, Clock } from 'lucide-react';

export const StudentAttendancePage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchAttendance = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await api.get('/api/dashboard/student');
      if (res.data?.success) {
        setData(res.data.data);
      } else {
        setError('Unable to load attendance history.');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load attendance history.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAttendance();
  }, []);

  if (loading) {
    return <PageSkeleton cards={0} rows={6} />;
  }

  if (error) {
    return <ErrorState title="Failed to load attendance" message={error} onRetry={fetchAttendance} />;
  }

  const { overall, subjects = [], recentActivity = [] } = data || {};

  return (
    <div className="space-y-6">
      <PageHeader
        title="Attendance Record & History"
        subtitle="Detailed course-wise attendance percentage, deficit recovery calculator, and attendance logs."
      />

      <RecoveryCalculatorCard
        percentage={overall?.percentage ?? 100}
        minThreshold={overall?.minThresholdPercentage || 75}
        classesNeeded={overall?.classesNeededToReachThreshold || 0}
        classesCanMiss={overall?.classesCanAffordToMiss || 0}
        totalConducted={overall?.totalConducted || 0}
        attended={overall?.attended || 0}
      />

      {/* Detailed Subject Breakdown */}
      <div className="ui-card overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between gap-2 bg-slate-50/60">
          <h2 className="font-bold text-slate-900 text-sm">Subject-Wise Breakdown</h2>
          <span className="text-xs font-semibold text-slate-500">{subjects.length} Enrolled Courses</span>
        </div>

        {subjects.length === 0 ? (
          <EmptyState icon={BookOpen} title="No enrolled courses" description="Your subject attendance breakdown will appear here." />
        ) : (
          <>
            {/* Mobile Cards */}
            <div className="md:hidden divide-y divide-slate-100">
              {subjects.map((s) => (
                <div key={s.subjectId} className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="font-mono text-xs font-bold text-blue-600">{s.code}</span>
                      <p className="text-sm font-bold text-slate-900 leading-snug">{s.name}</p>
                    </div>
                    <span className={`px-2.5 py-0.5 rounded-lg font-extrabold text-xs shrink-0 tabular-nums ${
                      s.isDefaulter ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'
                    }`}>
                      {s.percentage}%
                    </span>
                  </div>

                  <div className="grid grid-cols-5 gap-1 text-center text-[11px] bg-slate-50 p-2 rounded-xl border border-slate-100">
                    <div>
                      <p className="text-slate-400 text-[10px]">Held</p>
                      <p className="font-bold text-slate-800 tabular-nums">{s.totalConducted}</p>
                    </div>
                    <div>
                      <p className="text-emerald-600 text-[10px]">Pres</p>
                      <p className="font-bold text-emerald-700 tabular-nums">{s.presentCount}</p>
                    </div>
                    <div>
                      <p className="text-rose-600 text-[10px]">Abs</p>
                      <p className="font-bold text-rose-700 tabular-nums">{s.absentCount}</p>
                    </div>
                    <div>
                      <p className="text-amber-600 text-[10px]">Late</p>
                      <p className="font-bold text-amber-700 tabular-nums">{s.lateCount}</p>
                    </div>
                    <div>
                      <p className="text-indigo-600 text-[10px]">Exc</p>
                      <p className="font-bold text-indigo-700 tabular-nums">{s.excusedCount}</p>
                    </div>
                  </div>

                  <div className="text-xs">
                    {s.isDefaulter ? (
                      <span className="block text-amber-800 font-bold bg-amber-50 px-2.5 py-1.5 rounded-lg border border-amber-200">
                        Attend {s.classesNeededToReachThreshold} consecutive class{s.classesNeededToReachThreshold === 1 ? '' : 'es'}
                      </span>
                    ) : (
                      <span className="text-emerald-700 font-semibold">
                        Safe (Buffer: {s.classesCanAffordToMiss})
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50/90 border-b border-slate-200 text-slate-600 font-bold uppercase text-[11px]">
                  <tr>
                    <th className="py-3.5 px-4">Subject</th>
                    <th className="py-3.5 px-4">Conducted</th>
                    <th className="py-3.5 px-4">Present</th>
                    <th className="py-3.5 px-4">Absent</th>
                    <th className="py-3.5 px-4">Late</th>
                    <th className="py-3.5 px-4">Excused</th>
                    <th className="py-3.5 px-4">Percentage</th>
                    <th className="py-3.5 px-4">Eligibility Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {subjects.map((s) => (
                    <tr key={s.subjectId} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4">
                        <span className="font-mono font-bold text-slate-900 block">{s.code}</span>
                        <span className="text-slate-500 text-[11px]">{s.name}</span>
                      </td>
                      <td className="py-3.5 px-4 font-bold tabular-nums">{s.totalConducted}</td>
                      <td className="py-3.5 px-4 font-bold text-emerald-600 tabular-nums">{s.presentCount}</td>
                      <td className="py-3.5 px-4 font-bold text-rose-600 tabular-nums">{s.absentCount}</td>
                      <td className="py-3.5 px-4 font-bold text-amber-600 tabular-nums">{s.lateCount}</td>
                      <td className="py-3.5 px-4 font-bold text-indigo-600 tabular-nums">{s.excusedCount}</td>
                      <td className="py-3.5 px-4">
                        <span className={`px-2.5 py-0.5 rounded-md font-extrabold text-xs tabular-nums ${
                          s.isDefaulter ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'
                        }`}>
                          {s.percentage}%
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        {s.isDefaulter ? (
                          <span className="text-amber-800 font-bold bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200">
                            Attend {s.classesNeededToReachThreshold} consecutive class{s.classesNeededToReachThreshold === 1 ? '' : 'es'}
                          </span>
                        ) : (
                          <span className="text-emerald-700 font-semibold">
                            Safe (Buffer: {s.classesCanAffordToMiss})
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Attendance Activity Log */}
      <div className="ui-card overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between gap-2 bg-slate-50/60">
          <h2 className="font-bold text-slate-900 text-sm">Past Lecture Attendance Activity</h2>
          <span className="text-xs text-slate-400">Last 15 sessions</span>
        </div>

        <div className="divide-y divide-slate-100 text-xs">
          {recentActivity.length === 0 ? (
            <EmptyState icon={Clock} title="No attendance activity" description="Recorded lecture attendance will appear here." />
          ) : (
            recentActivity.map((a, idx) => (
              <div key={idx} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 hover:bg-slate-50/70 transition-colors">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-blue-600">{a.subject_code}</span>
                    <span className="font-bold text-slate-900">{a.subject_name}</span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {a.session_date} ({a.start_time.slice(0, 5)}) • "{a.topic || 'Class Session'}"
                  </p>
                </div>
                <div className="flex items-center justify-between sm:justify-end gap-2.5 shrink-0">
                  <span className="text-[11px] font-mono text-slate-400">{a.attendance_mode}</span>
                  <Badge status={a.status} />
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
