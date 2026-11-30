import React, { useState, useEffect } from 'react';
import api from '../../api/client';
import { Settings, Shield, Save, Clock, Check } from 'lucide-react';

export const SettingsPage = () => {
  const [settings, setSettings] = useState({
    minimum_attendance_percentage: '75',
    qr_token_validity_seconds: '45',
    excused_counts_as_attended: '0',
    late_counts_as_attended: '1'
  });
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  const fetchData = async () => {
    try {
      setLoading(true);
      const [setRes, logRes] = await Promise.all([
        api.get('/api/settings'),
        api.get('/api/settings/audit-logs')
      ]);
      if (setRes.data?.map) {
        setSettings((prev) => ({ ...prev, ...setRes.data.map }));
      }
      setAuditLogs(logRes.data?.data || []);
    } catch (err) {
      console.error(err);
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
      await api.put('/api/settings', { settings });
      setMessage('Attendance policies updated and applied institution-wide!');
      fetchData();
    } catch (err) {
      alert(err.response?.data?.message || 'Error saving settings');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-800 tracking-tight">System Settings & Audit Logs</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure attendance policies, QR expiry window and inspect audit log history.
          </p>
        </div>
      </div>

      {message && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-semibold flex items-center justify-between">
          <span>{message}</span>
          <button onClick={() => setMessage('')} className="text-emerald-600 hover:text-emerald-800 font-bold">×</button>
        </div>
      )}

      {/* Settings Form */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-6">
        <h3 className="text-sm font-bold text-slate-800 mb-4 flex items-center space-x-2">
          <Settings className="w-4 h-4 text-blue-600" />
          <span>Institutional Attendance Policies</span>
        </h3>

        <form onSubmit={handleSaveSettings} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Minimum Required Attendance Percentage (%)
              </label>
              <input
                type="number"
                min="50"
                max="100"
                required
                value={settings.minimum_attendance_percentage}
                onChange={(e) => setSettings({ ...settings, minimum_attendance_percentage: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold"
              />
              <p className="text-[11px] text-slate-400 mt-1">Default is 75% examination eligibility threshold.</p>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                QR Attendance Code Refresh Interval (Seconds)
              </label>
              <input
                type="number"
                min="15"
                max="180"
                required
                value={settings.qr_token_validity_seconds}
                onChange={(e) => setSettings({ ...settings, qr_token_validity_seconds: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold"
              />
              <p className="text-[11px] text-slate-400 mt-1">Token lifetime before expiring automatically.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between">
              <div>
                <p className="font-bold text-slate-800">Count EXCUSED as Attended</p>
                <p className="text-[11px] text-slate-500">Include approved medical leave in attended class count</p>
              </div>
              <input
                type="checkbox"
                checked={settings.excused_counts_as_attended === '1'}
                onChange={(e) => setSettings({ ...settings, excused_counts_as_attended: e.target.checked ? '1' : '0' })}
                className="w-4 h-4 text-blue-600 rounded"
              />
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between">
              <div>
                <p className="font-bold text-slate-800">Count LATE as Attended</p>
                <p className="text-[11px] text-slate-500">Treat students marked LATE as attended</p>
              </div>
              <input
                type="checkbox"
                checked={settings.late_counts_as_attended === '1'}
                onChange={(e) => setSettings({ ...settings, late_counts_as_attended: e.target.checked ? '1' : '0' })}
                className="w-4 h-4 text-blue-600 rounded"
              />
            </div>
          </div>

          <div className="pt-3">
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold flex items-center space-x-1.5 shadow-xs"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Saving Changes...' : 'Save Settings'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Audit Logs Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center space-x-2">
            <Clock className="w-4 h-4 text-blue-600" />
            <h3 className="font-bold text-slate-800 text-sm">System Audit Trail</h3>
          </div>
          <span className="text-xs text-slate-400">Last 100 system operations</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase text-[11px]">
              <tr>
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4">User</th>
                <th className="py-3 px-4">Action</th>
                <th className="py-3 px-4">Entity</th>
                <th className="py-3 px-4">Reason / Details</th>
                <th className="py-3 px-4">IP Address</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700 font-mono text-[11px]">
              {auditLogs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50">
                  <td className="py-2.5 px-4 font-sans text-slate-500">
                    {new Date(log.created_at).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  </td>
                  <td className="py-2.5 px-4 font-sans font-semibold text-slate-800">
                    {log.user_email || 'System'}
                  </td>
                  <td className="py-2.5 px-4 font-bold text-blue-600">{log.action}</td>
                  <td className="py-2.5 px-4">{log.entity} #{log.entity_id || '—'}</td>
                  <td className="py-2.5 px-4 font-sans max-w-xs truncate text-slate-600">
                    {log.reason || (log.new_values ? JSON.stringify(log.new_values) : '—')}
                  </td>
                  <td className="py-2.5 px-4 text-slate-400">{log.ip_address}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
