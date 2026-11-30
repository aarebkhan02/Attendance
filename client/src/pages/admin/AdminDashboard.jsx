import React, { useState, useEffect } from 'react';
import api from '../../api/client';
import { StatCard } from '../../components/common/StatCard';
import { Badge } from '../../components/common/Badge';
import {
  Users,
  GraduationCap,
  Building,
  CalendarCheck,
  Percent,
  AlertTriangle,
  Clock,
  TrendingDown,
  ArrowRight
} from 'lucide-react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';
import { Link } from 'react-router-dom';

export const AdminDashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDashboard = async () => {
    try {
      setLoading(true);
      const res = await api.get('/api/dashboard/admin');
      if (res.data?.success) {
        setData(res.data.data);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load dashboard metrics');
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

  if (error || !data) {
    return (
      <div className="p-6 bg-rose-50 border border-rose-200 rounded-xl text-rose-700">
        <p className="font-bold">Error loading dashboard</p>
        <p className="text-xs mt-1">{error}</p>
      </div>
    );
  }

  const { metrics, dailyTrend, departmentStats, lowestAttendanceStudents, recentModifications } = data;

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-800 tracking-tight">Admin Overview</h1>
          <p className="text-xs text-slate-500 mt-1">
            Real-time institution analytics, live attendance trends and low-attendance tracking.
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <Link
            to="/admin/reports"
            className="px-3.5 py-2 text-xs font-bold rounded-lg bg-blue-600 hover:bg-blue-700 text-white shadow-xs transition-colors"
          >
            Export Attendance Reports
          </Link>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatCard
          title="Total Students"
          value={metrics.totalStudents}
          icon={Users}
          color="blue"
          subtitle="Enrolled & active"
        />
        <StatCard
          title="Faculty Members"
          value={metrics.totalFaculty}
          icon={GraduationCap}
          color="purple"
          subtitle="Teaching staff"
        />
        <StatCard
          title="Departments"
          value={metrics.totalDepartments}
          icon={Building}
          color="indigo"
          subtitle="Academic units"
        />
        <StatCard
          title="Classes Today"
          value={metrics.classesConductedToday}
          icon={CalendarCheck}
          color="emerald"
          subtitle="Completed sessions"
        />
        <StatCard
          title="Average Attendance"
          value={`${metrics.averageAttendance}%`}
          icon={Percent}
          color={metrics.averageAttendance >= metrics.minThresholdPercentage ? 'emerald' : 'amber'}
          subtitle={`Min requirement: ${metrics.minThresholdPercentage}%`}
        />
        <StatCard
          title="Below Threshold"
          value={metrics.studentsBelowThresholdCount}
          icon={AlertTriangle}
          color="rose"
          subtitle={`< ${metrics.minThresholdPercentage}% Attendance`}
        />
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Daily Attendance Trend */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-slate-800 text-sm">Daily Attendance Trend (%)</h3>
              <p className="text-xs text-slate-400">Past conducted lectures attendance percentage</p>
            </div>
          </div>
          <div className="h-64">
            {dailyTrend?.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dailyTrend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorAtt" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.4}/>
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="session_date" tick={{ fontSize: 11, fill: '#64748b' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748b' }} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '8px', color: '#fff', fontSize: '12px' }}
                    formatter={(val) => [`${val}%`, 'Attendance']}
                  />
                  <Area type="monotone" dataKey="percentage" stroke="#2563eb" strokeWidth={2.5} fillOpacity={1} fill="url(#colorAtt)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">No session trend data available</div>
            )}
          </div>
        </div>

        {/* Department-wise Attendance */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-slate-800 text-sm">Department-wise Attendance (%)</h3>
              <p className="text-xs text-slate-400">Average attendance by academic department</p>
            </div>
          </div>
          <div className="h-64">
            {departmentStats?.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={departmentStats} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="code" tick={{ fontSize: 11, fill: '#64748b' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748b' }} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '8px', color: '#fff', fontSize: '12px' }}
                    formatter={(val) => [`${val}%`, 'Avg Attendance']}
                  />
                  <Bar dataKey="percentage" fill="#6366f1" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">No department statistics available</div>
            )}
          </div>
        </div>
      </div>

      {/* Two Column Section: Defaulters & Modifications */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Lowest Attendance Students (Defaulters) */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
            <div className="flex items-center space-x-2">
              <TrendingDown className="w-4 h-4 text-rose-600" />
              <h3 className="font-bold text-slate-800 text-sm">Low Attendance Students (&lt; {metrics.minThresholdPercentage}%)</h3>
            </div>
            <Link to="/admin/reports" className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center">
              View all <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </Link>
          </div>

          <div className="divide-y divide-slate-100">
            {lowestAttendanceStudents.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">
                All students currently meet the minimum threshold!
              </div>
            ) : (
              lowestAttendanceStudents.map((st) => (
                <div key={st.id} className="p-3.5 flex items-center justify-between hover:bg-slate-50/60 transition-colors">
                  <div>
                    <p className="text-xs font-bold text-slate-800">
                      {st.first_name} {st.last_name}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Roll: <span className="font-medium">{st.roll_number}</span> • Dept: {st.department_code || 'CSE'}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-extrabold text-rose-600">
                      {st.percentage}%
                    </span>
                    <p className="text-[10px] text-amber-700 font-medium">
                      Need {st.classesNeededToRecover} class{st.classesNeededToRecover === 1 ? '' : 'es'} to recover
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Recent Attendance Modifications (Audit Trail) */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
            <div className="flex items-center space-x-2">
              <Clock className="w-4 h-4 text-blue-600" />
              <h3 className="font-bold text-slate-800 text-sm">Recent Attendance Modifications</h3>
            </div>
            <Link to="/admin/settings" className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center">
              Audit log <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </Link>
          </div>

          <div className="divide-y divide-slate-100">
            {recentModifications.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">
                No recent attendance modifications recorded.
              </div>
            ) : (
              recentModifications.map((log) => {
                const oldVal = typeof log.old_values === 'string' ? JSON.parse(log.old_values || '{}') : log.old_values;
                const newVal = typeof log.new_values === 'string' ? JSON.parse(log.new_values || '{}') : log.new_values;

                return (
                  <div key={log.id} className="p-3.5 text-xs hover:bg-slate-50/60 transition-colors">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-bold text-slate-700">
                        {log.changed_by_email || 'Faculty'} edited Record #{log.entity_id}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {new Date(log.created_at).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <div className="flex items-center space-x-2 text-[11px] text-slate-600 mb-1">
                      <span>Changed from:</span>
                      <Badge status={oldVal?.status || 'UNKNOWN'} />
                      <span>to:</span>
                      <Badge status={newVal?.status || 'UNKNOWN'} />
                    </div>
                    {log.reason && (
                      <p className="text-[11px] text-slate-500 italic bg-slate-50 p-1.5 rounded border border-slate-100">
                        Reason: "{log.reason}"
                      </p>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
