import React, { useState, useEffect } from 'react';
import api from '../../api/client';
import { Badge } from '../../components/common/Badge';
import { Clock, Eye, Edit, Calendar, CheckCircle } from 'lucide-react';

export const FacultySessionsHistory = () => {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);

  // Selected session for viewing / editing records
  const [selectedSessionId, setSelectedSessionId] = useState(null);
  const [sessionDetail, setSessionDetail] = useState(null);
  const [students, setStudents] = useState([]);

  // Edit attendance record
  const [editRecord, setEditRecord] = useState(null);
  const [editStatus, setEditStatus] = useState('PRESENT');
  const [editReason, setEditReason] = useState('');
  const [editRemarks, setEditRemarks] = useState('');
  const [message, setMessage] = useState('');

  const fetchSessions = async () => {
    try {
      setLoading(true);
      const res = await api.get('/api/sessions');
      setSessions(res.data?.data || []);
    } catch (err) {
      console.error(err);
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
      alert('Error loading session records');
    }
  };

  const handleUpdateRecord = async (e) => {
    e.preventDefault();
    if (!editReason || editReason.length < 3) {
      alert('A mandatory reason is required for modifying finalized attendance records.');
      return;
    }

    try {
      await api.patch(`/api/attendance/${editRecord.attendance_id}`, {
        status: editStatus,
        remarks: editRemarks,
        reason: editReason
      });
      setEditRecord(null);
      setMessage('Attendance updated and logged into system audit trail.');
      openSessionDetail(selectedSessionId);
    } catch (err) {
      alert(err.response?.data?.message || 'Error updating record');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-800 tracking-tight">Session Attendance History</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Review historical lectures, view student check-in records, and edit attendance with mandatory audits.
        </p>
      </div>

      {message && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-semibold flex items-center justify-between">
          <span>{message}</span>
          <button onClick={() => setMessage('')} className="text-emerald-600 hover:text-emerald-800 font-bold">×</button>
        </div>
      )}

      {/* Sessions Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase text-[11px]">
              <tr>
                <th className="py-3 px-4">Date & Time</th>
                <th className="py-3 px-4">Subject</th>
                <th className="py-3 px-4">Section</th>
                <th className="py-3 px-4">Topic</th>
                <th className="py-3 px-4">Mode</th>
                <th className="py-3 px-4">Attended / Total</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {loading ? (
                <tr>
                  <td colSpan="8" className="py-12 text-center text-slate-400">Loading conducted sessions...</td>
                </tr>
              ) : sessions.length === 0 ? (
                <tr>
                  <td colSpan="8" className="py-12 text-center text-slate-400">No sessions conducted yet.</td>
                </tr>
              ) : (
                sessions.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3 px-4 font-bold text-slate-900">
                      {s.session_date} <span className="text-[10px] text-slate-400 font-normal">({s.start_time.slice(0, 5)})</span>
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-800">{s.subject_code} - {s.subject_name}</td>
                    <td className="py-3 px-4 font-medium">{s.section_name}</td>
                    <td className="py-3 px-4 max-w-xs truncate text-slate-600">{s.topic || 'Regular Lecture'}</td>
                    <td className="py-3 px-4 font-mono text-[11px]">{s.attendance_mode}</td>
                    <td className="py-3 px-4 font-bold text-blue-600">
                      {s.attended_count} / {s.marked_count}
                    </td>
                    <td className="py-3 px-4"><Badge status={s.status} /></td>
                    <td className="py-3 px-4">
                      <button
                        onClick={() => openSessionDetail(s.id)}
                        className="px-2.5 py-1 text-xs font-bold rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 flex items-center space-x-1"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Inspect Records</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Session Records Drawer / Modal */}
      {selectedSessionId && sessionDetail && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-3xl w-full p-6 shadow-xl border border-slate-200 max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3">
              <div>
                <h3 className="font-bold text-slate-800 text-base">
                  {sessionDetail.subject_code} - {sessionDetail.subject_name} ({sessionDetail.section_name})
                </h3>
                <p className="text-xs text-slate-500">
                  Date: {sessionDetail.session_date} • Topic: "{sessionDetail.topic}"
                </p>
              </div>
              <button onClick={() => setSelectedSessionId(null)} className="text-slate-400 hover:text-slate-600 font-bold text-lg">×</button>
            </div>

            <div className="flex-1 overflow-y-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase text-[11px] sticky top-0">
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
                      <td className="py-2.5 px-3 font-bold text-slate-900">{st.roll_number}</td>
                      <td className="py-2.5 px-3 font-semibold">{st.first_name} {st.last_name}</td>
                      <td className="py-2.5 px-3"><Badge status={st.status} /></td>
                      <td className="py-2.5 px-3 font-mono text-[11px] text-slate-400">{st.marked_mode || '—'}</td>
                      <td className="py-2.5 px-3 text-slate-500">{st.remarks || '—'}</td>
                      <td className="py-2.5 px-3">
                        {st.attendance_id && (
                          <button
                            onClick={() => {
                              setEditRecord(st);
                              setEditStatus(st.status);
                              setEditRemarks(st.remarks || '');
                              setEditReason('');
                            }}
                            className="px-2 py-0.5 text-[11px] font-bold rounded bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 border"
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

            <div className="pt-3 border-t border-slate-100 flex justify-end">
              <button
                onClick={() => setSelectedSessionId(null)}
                className="px-4 py-2 bg-slate-100 rounded-lg text-xs font-bold text-slate-700"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Record with Mandatory Reason Modal */}
      {editRecord && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <h3 className="font-bold text-slate-800 text-base">Edit Attendance Record</h3>
              <button onClick={() => setEditRecord(null)} className="text-slate-400 hover:text-slate-600 font-bold text-lg">×</button>
            </div>

            <form onSubmit={handleUpdateRecord} className="space-y-3 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                <p><strong>Student:</strong> {editRecord.first_name} {editRecord.last_name} ({editRecord.roll_number})</p>
                <p><strong>Current Status:</strong> <Badge status={editRecord.status} /></p>
              </div>

              <div>
                <label className="block font-semibold mb-1">New Attendance Status *</label>
                <select
                  required
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border rounded-lg font-bold"
                >
                  <option value="PRESENT">PRESENT</option>
                  <option value="ABSENT">ABSENT</option>
                  <option value="LATE">LATE</option>
                  <option value="EXCUSED">EXCUSED</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-rose-700 mb-1">
                  Mandatory Reason for Editing *
                </label>
                <textarea
                  required
                  rows="3"
                  placeholder="e.g. Student provided medical certificate; excused absence granted."
                  value={editReason}
                  onChange={(e) => setEditReason(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-rose-200 rounded-lg text-xs"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">Remarks (Optional)</label>
                <input
                  type="text"
                  value={editRemarks}
                  onChange={(e) => setEditRemarks(e.target.value)}
                  placeholder="Additional remarks"
                  className="w-full px-3 py-2 bg-slate-50 border rounded-lg"
                />
              </div>

              <div className="pt-3 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setEditRecord(null)}
                  className="px-3 py-2 border rounded-lg font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg font-bold"
                >
                  Save & Log Audit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
