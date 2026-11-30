import React, { useState, useEffect } from 'react';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { StatCard } from '../../components/common/StatCard';
import { Badge } from '../../components/common/Badge';
import { RecoveryCalculatorCard } from '../../components/common/RecoveryCalculatorCard';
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
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchDashboard = async () => {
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
    fetchDashboard();
  }, []);

  if (loading) {
    return (
      <div className="py-20 flex justify-center items-center">
        <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const { student, overall, subjects = [], todayTimetable = [], lowAttendanceAlerts = [] } = data || {};

  return (
    <div className="space-y-6">
      {/* Hero Welcome & Quick Scanner Button */}
      <div className="bg-gradient-to-r from-blue-600 to-indigo-700 rounded-2xl p-6 text-white shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-white/20 text-white inline-block mb-2">
            Roll: {student?.rollNumber} • {student?.sectionName}
          </span>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
            Hello, {student?.firstName}!
          </h1>
          <p className="text-xs sm:text-sm text-blue-100 mt-1 max-w-lg">
            Track your semester attendance in real-time, maintain examination eligibility, and scan classroom QR codes.
          </p>
        </div>

        <Link
          to="/student/scan"
          className="px-5 py-3 rounded-xl bg-white text-blue-700 hover:bg-blue-50 font-extrabold text-sm flex items-center justify-center space-x-2 shadow-lg transition-transform hover:scale-102"
        >
          <ScanLine className="w-5 h-5 text-blue-600" />
          <span>Open QR Scanner</span>
        </Link>
      </div>

      {/* Critical Alert if Below Threshold */}
      {lowAttendanceAlerts.length > 0 && (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl flex items-start space-x-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="text-xs text-amber-900">
            <p className="font-bold text-sm">Low Attendance Warning</p>
            <p className="mt-0.5">
              You are currently below the mandatory <strong>75%</strong> attendance in{' '}
              <strong>{lowAttendanceAlerts.map((s) => s.code).join(', ')}</strong>. Check the recovery calculator below to calculate the consecutive classes you must attend.
            </p>
          </div>
        </div>
      )}

      {/* High-Level Overview Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Overall Attendance"
          value={`${overall?.percentage || 100}%`}
          icon={Percent}
          color={overall?.percentage >= (overall?.minThresholdPercentage || 75) ? 'emerald' : 'rose'}
          subtitle={`Min Threshold: ${overall?.minThresholdPercentage || 75}%`}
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
        percentage={overall?.percentage || 100}
        minThreshold={overall?.minThresholdPercentage || 75}
        classesNeeded={overall?.classesNeededToReachThreshold || 0}
        classesCanMiss={overall?.classesCanAffordToMiss || 0}
        totalConducted={overall?.totalConducted || 0}
        attended={overall?.attended || 0}
      />

      {/* Subject-Wise Breakdown Cards */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="font-bold text-slate-800 text-base">Course-Wise Attendance</h3>
            <p className="text-xs text-slate-500">Subject-wise tracking and consecutive recovery calculations</p>
          </div>
          <Link to="/student/attendance" className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center">
            Detailed log <ArrowRight className="w-3.5 h-3.5 ml-1" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {subjects.map((sub) => {
            const isDefaulter = sub.isDefaulter;
            return (
              <div
                key={sub.subjectId}
                className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-4 flex flex-col justify-between hover:shadow-md transition-shadow"
              >
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-mono text-xs font-bold text-blue-600">{sub.code}</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                      {sub.credits} Credits
                    </span>
                  </div>

                  <h4 className="font-bold text-sm text-slate-800 mb-2 leading-snug line-clamp-1" title={sub.name}>
                    {sub.name}
                  </h4>

                  {/* Progress Bar */}
                  <div className="space-y-1 mb-3">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-500 font-medium">Attendance:</span>
                      <span className={`font-black ${isDefaulter ? 'text-rose-600' : 'text-emerald-600'}`}>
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
                      <p className="text-slate-400 font-medium">Held</p>
                      <p className="font-bold text-slate-800">{sub.totalConducted}</p>
                    </div>
                    <div>
                      <p className="text-emerald-600 font-medium">Attended</p>
                      <p className="font-bold text-emerald-700">{sub.attended}</p>
                    </div>
                    <div>
                      <p className="text-rose-600 font-medium">Absent</p>
                      <p className="font-bold text-rose-700">{sub.absentCount}</p>
                    </div>
                    <div>
                      <p className="text-amber-600 font-medium">Late</p>
                      <p className="font-bold text-amber-700">{sub.lateCount}</p>
                    </div>
                  </div>
                </div>

                {/* Consecutive Recovery Note */}
                <div className="mt-3 pt-2.5 border-t border-slate-100 text-[11px]">
                  {isDefaulter ? (
                    <span className="font-bold text-amber-700 flex items-center space-x-1">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      <span>Attend {sub.classesNeededToReachThreshold} class{sub.classesNeededToReachThreshold === 1 ? '' : 'es'} to reach 75%</span>
                    </span>
                  ) : (
                    <span className="font-medium text-emerald-700 flex items-center space-x-1">
                      <CheckCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>Can afford to miss {sub.classesCanAffordToMiss} class{sub.classesCanAffordToMiss === 1 ? '' : 'es'}</span>
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Today's Schedule */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center space-x-2">
            <Calendar className="w-4 h-4 text-blue-600" />
            <h3 className="font-bold text-slate-800 text-sm">Today's Class Schedule</h3>
          </div>
          <Link to="/student/timetable" className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center">
            Full timetable <ArrowRight className="w-3.5 h-3.5 ml-1" />
          </Link>
        </div>

        {todayTimetable.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-400">No classes scheduled for today.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {todayTimetable.map((slot) => (
              <div key={slot.id} className="p-3.5 rounded-xl border border-slate-100 bg-slate-50/60">
                <div className="flex justify-between items-start">
                  <span className="font-mono text-xs font-bold text-blue-600">{slot.subject_code}</span>
                  <span className="text-[10px] font-semibold text-slate-500">{slot.room_number || 'Room TBD'}</span>
                </div>
                <h4 className="font-bold text-xs text-slate-800 mt-1">{slot.subject_name}</h4>
                <p className="text-[11px] text-slate-500 mt-2 flex items-center space-x-1">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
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
