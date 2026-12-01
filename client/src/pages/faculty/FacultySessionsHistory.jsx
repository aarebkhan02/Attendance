import React, { useState, useEffect } from 'react';
import api from '../../api/client';
import { Badge } from '../../components/common/Badge';
import { PageHeader } from '../../components/common/PageHeader';
import { Modal } from '../../components/common/Modal';
import { AlertBanner, ErrorState, EmptyState } from '../../components/common/Feedback';
import { Clock, Eye, Edit } from 'lucide-react';

export const FacultySessionsHistory = () => {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedSessionId, setSelectedSessionId] = useState(null);
  const [sessionDetail, setSessionDetail] = useState(null);
  const [students, setStudents] = useState([]);

  const [editRecord, setEditRecord] = useState(null);
  const [editStatus, setEditStatus] = useState('PRESENT');
  const [editReason, setEditReason] = useState('');
  const [editRemarks, setEditRemarks] = useState('');
  const [modalError, setModalError] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  const fetchSessions = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await api.get('/api/sessions');
      setSessions(res.data?.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load conducted sessions.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSessions();
  }, []);

  const openSessionDetail = async (id) => {
    try {
      setSelectedSessionId(id);
      const res = await api.get(`/api/attendance/session/${id}`);
      if (res.data?.success) {
        setSessionDetail(res.data.session);
        setStudents(res.data.students || []);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Error loading session records');
      setSelectedSessionId(null);
    }
  };

  const openEditRecord = (st) => {
    setEditRecord(st);
    setEditStatus(st.status);
    setEditRemarks(st.remarks || '');
    setEditReason('');
    setModalError('');
  };

  const handleUpdateRecord = async (e) => {
    e.preventDefault();
    if (!editReason || editReason.trim().length < 3) {
      setModalError('A mandatory reason (minimum 3 characters) is required for modifying finalized records.');
      return;
    }

    try {
      setSaving(true);
      setModalError('');
      await api.patch(`/api/attendance/${editRecord.attendance_id}`, {
        status: editStatus,
        remarks: editRemarks,
        reason: editReason
      });
      setEditRecord(null);
      setMessage('Attendance updated and logged into system audit trail.');
      openSessionDetail(selectedSessionId);
    } catch (err) {
      setModalError(err.response?.data?.message || 'Error updating record');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Session Attendance History"
        subtitle="Review historical lectures, inspect student check-in records, and edit attendance with mandatory audits."
      />

      <AlertBanner type="success" message={message} onDismiss={() => setMessage('')} />

      {error ? (
        <ErrorState title="Failed to load sessions" message={error} onRetry={fetchSessions} />
      ) : (
        <div className="ui-card overflow-hidden">
          {loading ? (
            <div className="p-5 space-y-3 animate-pulse">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-12 bg-slate-100 rounded-xl" />
              ))}
            </div>
          ) : sessions.length === 0 ? (
            <EmptyState icon={Clock} title="No conducted sessions" description="Lectures you conduct will appear here." />
          ) : (
            <>
              {/* Mobile Cards */}
              <div className="md:hidden divide-y divide-slate-100">
                {sessions.map((s) => (
                  <div key={s.id} className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900">
                          {s.subject_code} - {s.subject_name}
                        </p>
                        <p className="text-xs text-slate-500">
                          {s.session_date} ({s.start_time.slice(0, 5)}) • {s.section_name}
                        </p>
                      </div>
                      <Badge status={s.status} />
                    </div>
                    <p className="text-xs text-slate-600 truncate">Topic: {s.topic || 'Regular Lecture'}</p>
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="text-xs font-bold text-blue-600 tabular-nums">
                        {s.attended_count} / {s.marked_count} Attended ({s.attendance_mode})
                      </span>
                      <button
                        type="button"
                        onClick={() => openSessionDetail(s.id)}
                        className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 text-xs font-bold rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Inspect</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50/90 border-b border-slate-200 text-slate-600 font-bold uppercase text-[11px]">
                    <tr>
                      <th className="py-3.5 px-4">Date & Time</th>
                      <th className="py-3.5 px-4">Subject</th>
                      <th className="py-3.5 px-4">Section</th>
                      <th className="py-3.5 px-4">Topic</th>
                      <th className="py-3.5 px-4">Mode</th>
                      <th className="py-3.5 px-4">Attended / Total</th>
                      <th className="py-3.5 px-4">Status</th>
                      <th className="py-3.5 px-4">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {sessions.map((s) => (
                      <tr key={s.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3.5 px-4 font-bold text-slate-900 whitespace-nowrap">
                          {s.session_date} <span className="text-[11px] text-slate-400 font-normal">({s.start_time.slice(0, 5)})</span>
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-slate-900">{s.subject_code} - {s.subject_name}</td>
                        <td className="py-3.5 px-4 font-medium">{s.section_name}</td>
                        <td className="py-3.5 px-4 max-w-xs truncate text-slate-600">{s.topic || 'Regular Lecture'}</td>
                        <td className="py-3.5 px-4 font-mono text-[11px]">{s.attendance_mode}</td>
                        <td className="py-3.5 px-4 font-bold text-blue-600 tabular-nums">
                          {s.attended_count} / {s.marked_count}
                        </td>
                        <td className="py-3.5 px-4"><Badge status={s.status} /></td>
                        <td className="py-3.5 px-4">
                          <button
                            type="button"
                            onClick={() => openSessionDetail(s.id)}
                            className="px-3 py-1.5 text-xs font-bold rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Inspect</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}

      {/* Session Records Modal */}
      <Modal
        isOpen={Boolean(selectedSessionId && sessionDetail)}
        onClose={() => setSelectedSessionId(null)}
        title={sessionDetail ? `${sessionDetail.subject_code} - ${sessionDetail.subject_name} (${sessionDetail.section_name})` : 'Session Details'}
        subtitle={sessionDetail ? `Date: ${sessionDetail.session_date} • Topic: "${sessionDetail.topic}"` : ''}
        maxWidth="max-w-3xl"
        footer={
          <button type="button" onClick={() => setSelectedSessionId(null)} className="ui-btn-secondary w-full sm:w-auto">
            Close
          </button>
        }
      >
        {/* Mobile Student Cards */}
        <div className="md:hidden divide-y divide-slate-100">
          {students.map((st) => (
            <div key={st.student_id} className="py-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-900 truncate">{st.first_name} {st.last_name}</p>
                <p className="text-xs font-mono text-slate-500">{st.roll_number} {st.marked_mode ? `• ${st.marked_mode}` : ''}</p>
                {st.remarks && <p className="text-[11px] text-slate-500 mt-0.5">{st.remarks}</p>}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Badge status={st.status} />
                {st.attendance_id && (
                  <button
                    type="button"
                    onClick={() => openEditRecord(st)}
                    aria-label="Edit student record"
                    className="w-9 h-9 rounded-lg bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 border border-slate-200 flex items-center justify-center cursor-pointer"
                  >
                    <Edit className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase text-[11px]">
              <tr>
                <th className="py-2.5 px-3">Roll Number</th>
                <th className="py-2.5 px-3">Student Name</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3">Mode</th>
                <th className="py-2.5 px-3">Remarks</th>
                <th className="py-2.5 px-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {students.map((st) => (
                <tr key={st.student_id} className="hover:bg-slate-50">
                  <td className="py-2.5 px-3 font-mono font-bold text-slate-900">{st.roll_number}</td>
                  <td className="py-2.5 px-3 font-semibold">{st.first_name} {st.last_name}</td>
                  <td className="py-2.5 px-3"><Badge status={st.status} /></td>
                  <td className="py-2.5 px-3 font-mono text-[11px] text-slate-400">{st.marked_mode || '—'}</td>
                  <td className="py-2.5 px-3 text-slate-500">{st.remarks || '—'}</td>
                  <td className="py-2.5 px-3">
                    {st.attendance_id && (
                      <button
                        type="button"
                        onClick={() => openEditRecord(st)}
                        className="px-2.5 py-1 text-[11px] font-bold rounded-lg bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 border border-slate-200 cursor-pointer"
                      >
                        Edit
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Modal>

      {/* Edit Record Modal */}
      <Modal
        isOpen={Boolean(editRecord)}
        onClose={() => setEditRecord(null)}
        title="Edit Attendance Record"
        maxWidth="max-w-md"
      >
        {editRecord && (
          <form onSubmit={handleUpdateRecord} className="space-y-4">
            <AlertBanner type="error" message={modalError} onDismiss={() => setModalError('')} />

            <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1.5">
              <p><strong>Student:</strong> {editRecord.first_name} {editRecord.last_name} ({editRecord.roll_number})</p>
              <div className="flex items-center gap-2">
                <strong>Current Status:</strong> <Badge status={editRecord.status} />
              </div>
            </div>

            <div>
              <label className="ui-label">New Attendance Status *</label>
              <select
                required
                value={editStatus}
                onChange={(e) => setEditStatus(e.target.value)}
                className="ui-select font-bold"
              >
                <option value="PRESENT">PRESENT</option>
                <option value="ABSENT">ABSENT</option>
                <option value="LATE">LATE</option>
                <option value="EXCUSED">EXCUSED</option>
              </select>
            </div>

            <div>
              <label className="ui-label text-rose-700">Mandatory Reason for Editing *</label>
              <textarea
                required
                rows="3"
                placeholder="e.g. Student provided medical certificate; excused absence granted."
                value={editReason}
                onChange={(e) => setEditReason(e.target.value)}
                className="ui-input min-h-[84px] border-rose-200 focus:border-rose-400"
              />
            </div>

            <div>
              <label className="ui-label">Remarks (Optional)</label>
              <input
                type="text"
                value={editRemarks}
                onChange={(e) => setEditRemarks(e.target.value)}
                placeholder="Additional remarks"
                className="ui-input"
              />
            </div>

            <div className="pt-3 border-t border-slate-100 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
              <button type="button" onClick={() => setEditRecord(null)} className="ui-btn-secondary w-full sm:w-auto">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="ui-btn-primary w-full sm:w-auto">
                {saving ? 'Saving...' : 'Save & Log Audit'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};
