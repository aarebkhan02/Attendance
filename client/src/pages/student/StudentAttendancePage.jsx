import React, { useState, useEffect } from 'react';
import api from '../../api/client';
import { Badge } from '../../components/common/Badge';
import { RecoveryCalculatorCard } from '../../components/common/RecoveryCalculatorCard';
import { ClipboardCheck, Calendar, BookOpen, AlertCircle } from 'lucide-react';

export const StudentAttendancePage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchAttendance = async () => {
    try {
      setLoading(true);
      const res = await api.get('/api/dashboard/student');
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
    fetchAttendance();
  }, []);

  if (loading) {
    return (
      <div className="py-20 flex justify-center items-center">
        <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const { overall, subjects = [], recentActivity = [] } = data || {};

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-800 tracking-tight">Attendance Record & History</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Detailed course-wise attendance percentage, deficit recovery calculator and attendance logs.
        </p>
      </div>

      {/* Recovery Card */}
      <RecoveryCalculatorCard
        percentage={overall?.percentage || 100}
        minThreshold={overall?.minThresholdPercentage || 75}
        classesNeeded={overall?.classesNeededToReachThreshold || 0}
        classesCanMiss={overall?.classesCanAffordToMiss || 0}
        totalConducted={overall?.totalConducted || 0}
        attended={overall?.attended || 0}
      />

      {/* Detailed Subject Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <h3 className="font-bold text-slate-800 text-sm">Subject-Wise Breakdown</h3>
          <span className="text-xs font-semibold text-slate-500">{subjects.length} Enrolled Courses</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase text-[11px]">
              <tr>
                <th className="py-3 px-4">Subject</th>
                <th className="py-3 px-4">Conducted</th>
                <th className="py-3 px-4">Present</th>
                <th className="py-3 px-4">Absent</th>
                <th className="py-3 px-4">Late</th>
                <th className="py-3 px-4">Excused</th>
                <th className="py-3 px-4">Percentage</th>
                <th className="py-3 px-4">Eligibility Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {subjects.map((s) => (
                <tr key={s.subjectId} className="hover:bg-slate-50 transition-colors">
                  <td className="py-3 px-4">
                    <span className="font-bold text-slate-900 block">{s.code}</span>
                    <span className="text-slate-500 text-[11px]">{s.name}</span>
                  </td>
                  <td className="py-3 px-4 font-bold">{s.totalConducted}</td>
                  <td className="py-3 px-4 font-bold text-emerald-600">{s.presentCount}</td>
                  <td className="py-3 px-4 font-bold text-rose-600">{s.absentCount}</td>
                  <td className="py-3 px-4 font-bold text-amber-600">{s.lateCount}</td>
                  <td className="py-3 px-4 font-bold text-indigo-600">{s.excusedCount}</td>
                  <td className="py-3 px-4">
                    <span className={`px-2 py-0.5 rounded font-extrabold text-xs ${
                      s.isDefaulter ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'
                    }`}>
                      {s.percentage}%
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    {s.isDefaulter ? (
                      <span className="text-amber-800 font-bold bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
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
      </div>

      {/* Attendance Activity Log */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <h3 className="font-bold text-slate-800 text-sm">Past Lecture Attendance Activity</h3>
          <span className="text-xs text-slate-400">Last 15 sessions</span>
        </div>

        <div className="divide-y divide-slate-100 text-xs">
          {recentActivity.length === 0 ? (
            <div className="p-8 text-center text-slate-400">No attendance activity recorded yet.</div>
          ) : (
            recentActivity.map((a, idx) => (
              <div key={idx} className="p-3.5 flex items-center justify-between hover:bg-slate-50 transition-colors">
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="font-mono text-xs font-bold text-blue-600">{a.subject_code}</span>
                    <span className="font-bold text-slate-800">{a.subject_name}</span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Date: {a.session_date} ({a.start_time.slice(0, 5)}) • Topic: "{a.topic || 'Class Session'}"
                  </p>
                </div>
                <div className="flex items-center space-x-3">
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
