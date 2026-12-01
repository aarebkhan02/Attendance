import React, { useState, useEffect } from 'react';
import api from '../../api/client';
import { StatCard } from '../../components/common/StatCard';
import { Badge } from '../../components/common/Badge';
import { PageHeader } from '../../components/common/PageHeader';
import { ErrorState, EmptyState, PageSkeleton } from '../../components/common/Feedback';
import {
  Users,
  GraduationCap,
  Building,
  CalendarCheck,
  Percent,
  AlertTriangle,
  Clock,
  TrendingDown,
  ArrowRight,
  FileSpreadsheet,
  BarChart3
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
      setError('');
      const res = await api.get('/api/dashboard/admin');
      if (res.data?.success) {
        setData(res.data.data);
      } else {
        setError('Unable to load dashboard analytics.');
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
    return <PageSkeleton cards={6} rows={4} />;
  }

  if (error || !data) {
    return <ErrorState title="Error loading Admin Dashboard" message={error} onRetry={fetchDashboard} />;
  }

  const { metrics, dailyTrend, departmentStats, lowestAttendanceStudents, recentModifications } = data;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Admin Overview"
        subtitle="Real-time institution analytics, live attendance trends, and low-attendance tracking."
        actions={
          <Link to="/admin/reports" className="ui-btn-primary w-full sm:w-auto">
            <FileSpreadsheet className="w-4 h-4" />
            <span>Export Attendance Reports</span>
          </Link>
        }
      />

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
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
        <div className="ui-card p-4 sm:p-5 min-w-0">
          <div className="mb-4">
            <h2 className="font-bold text-slate-900 text-sm sm:text-base">Daily Attendance Trend (%)</h2>
            <p className="text-xs text-slate-500 mt-0.5">Past conducted lectures attendance percentage</p>
          </div>
          <div className="h-60 sm:h-64 w-full min-w-0">
            {dailyTrend?.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dailyTrend} margin={{ top: 10, right: 8, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorAtt" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis
                    dataKey="session_date"
                    tick={{ fontSize: 10, fill: '#64748b' }}
                    tickFormatter={(val) => String(val).slice(5)}
                    minTickGap={16}
                  />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: '#64748b' }} width={36} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      border: 'none',
                      borderRadius: '10px',
                      color: '#fff',
                      fontSize: '12px'
                    }}
                    formatter={(val) => [`${val}%`, 'Attendance']}
                  />
                  <Area type="monotone" dataKey="percentage" stroke="#2563eb" strokeWidth={2.5} fillOpacity={1} fill="url(#colorAtt)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState icon={BarChart3} title="No trend data yet" description="Completed sessions will populate this chart." />
            )}
          </div>
        </div>

        {/* Department-wise Attendance */}
        <div className="ui-card p-4 sm:p-5 min-w-0">
          <div className="mb-4">
            <h2 className="font-bold text-slate-900 text-sm sm:text-base">Department-wise Attendance (%)</h2>
            <p className="text-xs text-slate-500 mt-0.5">Average attendance by academic department</p>
          </div>
          <div className="h-60 sm:h-64 w-full min-w-0">
            {departmentStats?.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={departmentStats} margin={{ top: 10, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="code" tick={{ fontSize: 10, fill: '#64748b' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: '#64748b' }} width={36} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      border: 'none',
                      borderRadius: '10px',
                      color: '#fff',
                      fontSize: '12px'
                    }}
                    formatter={(val) => [`${val}%`, 'Avg Attendance']}
                  />
                  <Bar dataKey="percentage" fill="#6366f1" radius={[6, 6, 0, 0]} maxBarSize={48} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState icon={Building} title="No department stats yet" description="Department averages appear once sessions are finalized." />
            )}
          </div>
        </div>
      </div>

      {/* Two Column Section: Defaulters & Modifications */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Lowest Attendance Students (Defaulters) */}
        <div className="ui-card overflow-hidden min-w-0">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between gap-2 bg-slate-50/60">
            <div className="flex items-center gap-2 min-w-0">
              <TrendingDown className="w-4 h-4 text-rose-600 shrink-0" />
              <h2 className="font-bold text-slate-900 text-sm truncate">
                Low Attendance (&lt; {metrics.minThresholdPercentage}%)
              </h2>
            </div>
            <Link to="/admin/reports" className="text-xs font-semibold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1 shrink-0">
              <span>View all</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-slate-100">
            {lowestAttendanceStudents.length === 0 ? (
              <EmptyState title="All students on track" description="Everyone currently meets the minimum attendance threshold." />
            ) : (
              lowestAttendanceStudents.map((st) => (
                <div key={st.id} className="p-4 flex items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors">
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                      {st.first_name} {st.last_name}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5 truncate">
                      Roll: <span className="font-semibold text-slate-700">{st.roll_number}</span> • {st.department_code || 'CSE'}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-sm font-extrabold text-rose-600 tabular-nums">
                      {st.percentage}%
                    </span>
                    <p className="text-[11px] text-amber-700 font-medium">
                      Need {st.classesNeededToRecover} class{st.classesNeededToRecover === 1 ? '' : 'es'}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Recent Attendance Modifications (Audit Trail) */}
        <div className="ui-card overflow-hidden min-w-0">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between gap-2 bg-slate-50/60">
            <div className="flex items-center gap-2 min-w-0">
              <Clock className="w-4 h-4 text-blue-600 shrink-0" />
              <h2 className="font-bold text-slate-900 text-sm truncate">Recent Modifications</h2>
            </div>
            <Link to="/admin/settings" className="text-xs font-semibold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1 shrink-0">
              <span>Audit log</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-slate-100">
            {recentModifications.length === 0 ? (
              <EmptyState icon={Clock} title="No modifications yet" description="Attendance edits with audit reasons appear here." />
            ) : (
              recentModifications.map((log) => {
                const oldVal = typeof log.old_values === 'string' ? JSON.parse(log.old_values || '{}') : log.old_values;
                const newVal = typeof log.new_values === 'string' ? JSON.parse(log.new_values || '{}') : log.new_values;

                return (
                  <div key={log.id} className="p-4 text-xs hover:bg-slate-50/70 transition-colors space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-1">
                      <span className="font-bold text-slate-800 break-all">
                        {log.changed_by_email || 'Faculty'} edited #{log.entity_id}
                      </span>
                      <span className="text-[11px] text-slate-400 shrink-0">
                        {new Date(log.created_at).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-600">
                      <span>From</span>
                      <Badge status={oldVal?.status || 'UNKNOWN'} />
                      <span>to</span>
                      <Badge status={newVal?.status || 'UNKNOWN'} />
                    </div>
                    {log.reason && (
                      <p className="text-[11px] text-slate-600 italic bg-slate-50 p-2 rounded-lg border border-slate-100 break-words">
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
