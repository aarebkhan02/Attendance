import React, { useState, useEffect } from 'react';
import api from '../../api/client';
import { PageHeader } from '../../components/common/PageHeader';
import { AlertBanner, ErrorState, EmptyState, PageSkeleton } from '../../components/common/Feedback';
import { Settings, Save, Clock } from 'lucide-react';

export const SettingsPage = () => {
  const [settings, setSettings] = useState({
    minimum_attendance_percentage: '75',
    qr_token_validity_seconds: '45',
    excused_counts_as_attended: '0',
    late_counts_as_attended: '1'
  });
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [saveError, setSaveError] = useState('');

  const fetchData = async () => {
    try {
      setLoading(true);
      setError('');
      const [setRes, logRes] = await Promise.all([
        api.get('/api/settings'),
        api.get('/api/settings/audit-logs')
      ]);
      if (setRes.data?.map) {
        setSettings((prev) => ({ ...prev, ...setRes.data.map }));
      }
      setAuditLogs(logRes.data?.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load settings and audit logs.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      setSaveError('');
      await api.put('/api/settings', { settings });
      setMessage('Attendance policies updated and applied institution-wide!');
      fetchData();
    } catch (err) {
      setSaveError(err.response?.data?.message || 'Error saving settings');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <PageSkeleton cards={0} rows={6} />;
  }

  if (error) {
    return <ErrorState title="Failed to load settings" message={error} onRetry={fetchData} />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="System Settings & Audit Logs"
        subtitle="Configure attendance policies, QR expiry window, and inspect audit log history."
      />

      <AlertBanner type="success" message={message} onDismiss={() => setMessage('')} />
      <AlertBanner type="error" message={saveError} onDismiss={() => setSaveError('')} />

      {/* Settings Form */}
      <div className="ui-card p-5 sm:p-6">
        <h2 className="text-sm sm:text-base font-bold text-slate-900 mb-4 flex items-center gap-2">
          <Settings className="w-4 h-4 text-blue-600" />
          <span>Institutional Attendance Policies</span>
        </h2>

        <form onSubmit={handleSaveSettings} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="min-att" className="ui-label">
                Minimum Required Attendance Percentage (%)
              </label>
              <input
                id="min-att"
                type="number"
                min="50"
                max="100"
                required
                value={settings.minimum_attendance_percentage}
                onChange={(e) => setSettings({ ...settings, minimum_attendance_percentage: e.target.value })}
                className="ui-input font-bold"
              />
              <p className="text-xs text-slate-400 mt-1">Default is 75% examination eligibility threshold.</p>
            </div>

            <div>
              <label htmlFor="qr-valid" className="ui-label">
                QR Attendance Code Refresh Interval (Seconds)
              </label>
              <input
                id="qr-valid"
                type="number"
                min="15"
                max="180"
                required
                value={settings.qr_token_validity_seconds}
                onChange={(e) => setSettings({ ...settings, qr_token_validity_seconds: e.target.value })}
                className="ui-input font-bold"
              />
              <p className="text-xs text-slate-400 mt-1">Token lifetime before expiring automatically.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <label className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between gap-3 cursor-pointer">
              <div>
                <p className="text-xs sm:text-sm font-bold text-slate-800">Count EXCUSED as Attended</p>
                <p className="text-xs text-slate-500 mt-0.5">Include approved medical leave in attended class count</p>
              </div>
              <input
                type="checkbox"
                checked={settings.excused_counts_as_attended === '1'}
                onChange={(e) => setSettings({ ...settings, excused_counts_as_attended: e.target.checked ? '1' : '0' })}
                className="w-5 h-5 text-blue-600 rounded shrink-0 cursor-pointer"
              />
            </label>

            <label className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between gap-3 cursor-pointer">
              <div>
                <p className="text-xs sm:text-sm font-bold text-slate-800">Count LATE as Attended</p>
                <p className="text-xs text-slate-500 mt-0.5">Treat students marked LATE as attended</p>
              </div>
              <input
                type="checkbox"
                checked={settings.late_counts_as_attended === '1'}
                onChange={(e) => setSettings({ ...settings, late_counts_as_attended: e.target.checked ? '1' : '0' })}
                className="w-5 h-5 text-blue-600 rounded shrink-0 cursor-pointer"
              />
            </label>
          </div>

          <div className="pt-2">
            <button type="submit" disabled={saving} className="ui-btn-primary w-full sm:w-auto">
              <Save className="w-4 h-4" />
              <span>{saving ? 'Saving Changes...' : 'Save Settings'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Audit Logs */}
      <div className="ui-card overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between gap-2 bg-slate-50/60">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-blue-600" />
            <h2 className="font-bold text-slate-900 text-sm">System Audit Trail</h2>
          </div>
          <span className="text-xs text-slate-400">Last 100 operations</span>
        </div>

        {auditLogs.length === 0 ? (
          <EmptyState icon={Clock} title="No audit logs yet" />
        ) : (
          <>
            {/* Mobile Cards */}
            <div className="md:hidden divide-y divide-slate-100">
              {auditLogs.map((log) => (
                <div key={log.id} className="p-4 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-bold text-blue-600">{log.action}</span>
                    <span className="text-[11px] text-slate-400">
                      {new Date(log.created_at).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <p className="font-semibold text-slate-800 break-all">
                    {log.user_email || 'System'} • {log.entity} #{log.entity_id || '—'}
                  </p>
                  <p className="text-slate-600 break-words">
                    {log.reason || (log.new_values ? JSON.stringify(log.new_values) : '—')}
                  </p>
                </div>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50/90 border-b border-slate-200 text-slate-600 font-bold uppercase text-[11px]">
                  <tr>
                    <th className="py-3.5 px-4">Timestamp</th>
                    <th className="py-3.5 px-4">User</th>
                    <th className="py-3.5 px-4">Action</th>
                    <th className="py-3.5 px-4">Entity</th>
                    <th className="py-3.5 px-4">Reason / Details</th>
                    <th className="py-3.5 px-4">IP Address</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700 font-mono text-[11px]">
                  {auditLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/80">
                      <td className="py-3 px-4 font-sans text-slate-500 whitespace-nowrap">
                        {new Date(log.created_at).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </td>
                      <td className="py-3 px-4 font-sans font-semibold text-slate-800">
                        {log.user_email || 'System'}
                      </td>
                      <td className="py-3 px-4 font-bold text-blue-600">{log.action}</td>
                      <td className="py-3 px-4">{log.entity} #{log.entity_id || '—'}</td>
                      <td className="py-3 px-4 font-sans max-w-xs truncate text-slate-600">
                        {log.reason || (log.new_values ? JSON.stringify(log.new_values) : '—')}
                      </td>
                      <td className="py-3 px-4 text-slate-400">{log.ip_address}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
