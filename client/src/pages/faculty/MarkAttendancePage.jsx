import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import api from '../../api/client';
import { Badge } from '../../components/common/Badge';
import { PageHeader } from '../../components/common/PageHeader';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { AlertBanner, ErrorState, EmptyState } from '../../components/common/Feedback';
import { Save, CheckCircle2, Play, Users } from 'lucide-react';

export const MarkAttendancePage = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const [assignments, setAssignments] = useState([]);
  const [selectedAssignment, setSelectedAssignment] = useState('');
  const [topic, setTopic] = useState('Lecture Session');
  const [sessionType, setSessionType] = useState('REGULAR');

  const [activeSession, setActiveSession] = useState(null);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [showFinalizeConfirm, setShowFinalizeConfirm] = useState(false);

  useEffect(() => {
    fetchAssignments();
  }, []);

  const fetchAssignments = async () => {
    try {
      setError('');
      const res = await api.get('/api/faculty/my/assignments');
      const data = res.data?.data || [];
      setAssignments(data);

      if (location.state?.sessionId) {
        loadSessionAttendance(location.state.sessionId);
      } else if (data.length > 0) {
        setSelectedAssignment(data[0].assignment_id);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load assigned courses.');
    }
  };

  const startOrOpenSession = async (e) => {
    e.preventDefault();
    const assignment = assignments.find((a) => a.assignment_id === parseInt(selectedAssignment, 10));
    if (!assignment) return;

    try {
      setLoading(true);
      setMessage('');
      setError('');
      const res = await api.post('/api/sessions', {
        subjectId: assignment.subject_id,
        sectionId: assignment.section_id,
        topic,
        sessionType,
        attendanceMode: 'MANUAL'
      });

      if (res.data?.success) {
        loadSessionAttendance(res.data.data.id);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Error starting session');
    } finally {
      setLoading(false);
    }
  };

  const loadSessionAttendance = async (sessionId) => {
    try {
      setLoading(true);
      setError('');
      const res = await api.get(`/api/attendance/session/${sessionId}`);
      if (res.data?.success) {
        setActiveSession(res.data.session);
        const studentList = (res.data.students || []).map((s) => ({
          ...s,
          currentStatus: s.status === 'UNMARKED' ? 'PRESENT' : s.status,
          remarks: s.remarks || ''
        }));
        setStudents(studentList);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Error loading attendance list');
    } finally {
      setLoading(false);
    }
  };

  const setStudentStatus = (studentId, status) => {
    setStudents((prev) =>
      prev.map((s) => (s.student_id === studentId ? { ...s, currentStatus: status } : s))
    );
  };

  const markAll = (status) => {
    setStudents((prev) => prev.map((s) => ({ ...s, currentStatus: status })));
  };

  const handleSaveAttendance = async () => {
    if (!activeSession) return;
    try {
      setSaving(true);
      setError('');
      const records = students.map((s) => ({
        studentId: s.student_id,
        status: s.currentStatus,
        remarks: s.remarks || null
      }));

      await api.post('/api/attendance/manual', {
        sessionId: activeSession.id,
        records
      });

      setMessage('Attendance draft saved successfully!');
    } catch (err) {
      setError(err.response?.data?.message || 'Error saving attendance');
    } finally {
      setSaving(false);
    }
  };

  const confirmFinalizeAttendance = async () => {
    if (!activeSession) return;
    try {
      setSaving(true);
      setError('');
      const records = students.map((s) => ({
        studentId: s.student_id,
        status: s.currentStatus,
        remarks: s.remarks || null
      }));
      await api.post('/api/attendance/manual', {
        sessionId: activeSession.id,
        records
      });

      await api.post('/api/attendance/finalize', {
        sessionId: activeSession.id
      });

      setShowFinalizeConfirm(false);
      navigate('/faculty');
    } catch (err) {
      setShowFinalizeConfirm(false);
      setError(err.response?.data?.message || 'Error finalizing attendance');
    } finally {
      setSaving(false);
    }
  };

  const presentCount = students.filter((s) => s.currentStatus === 'PRESENT').length;
  const absentCount = students.filter((s) => s.currentStatus === 'ABSENT').length;
  const lateCount = students.filter((s) => s.currentStatus === 'LATE').length;
  const excusedCount = students.filter((s) => s.currentStatus === 'EXCUSED').length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Manual Attendance Portal"
        subtitle="Take roll call, mark student attendance with one-click bulk actions, and finalize sessions."
      />

      <AlertBanner type="success" message={message} onDismiss={() => setMessage('')} />
      {error && <ErrorState title="Session Notice" message={error} onRetry={activeSession ? () => loadSessionAttendance(activeSession.id) : fetchAssignments} />}

      {!activeSession ? (
        <div className="ui-card p-5 sm:p-6 max-w-xl">
          <h2 className="text-sm sm:text-base font-bold text-slate-900 mb-4 flex items-center gap-2">
            <Users className="w-4 h-4 text-blue-600" />
            <span>Start a Class Attendance Session</span>
          </h2>

          {assignments.length === 0 && !loading ? (
            <EmptyState title="No assigned courses" description="No courses are currently assigned to your faculty profile." />
          ) : (
            <form onSubmit={startOrOpenSession} className="space-y-4">
              <div>
                <label className="ui-label">Select Assigned Course & Section *</label>
                <select
                  required
                  value={selectedAssignment}
                  onChange={(e) => setSelectedAssignment(e.target.value)}
                  className="ui-select"
                >
                  {assignments.map((a) => (
                    <option key={a.assignment_id} value={a.assignment_id}>
                      {a.subject_code} - {a.subject_name} ({a.section_name}) • {a.total_enrolled} Enrolled
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="ui-label">Lecture Topic / Notes</label>
                <input
                  type="text"
                  required
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="e.g. Relational Calculus & Indexing"
                  className="ui-input"
                />
              </div>

              <div>
                <label className="ui-label">Session Type</label>
                <select
                  value={sessionType}
                  onChange={(e) => setSessionType(e.target.value)}
                  className="ui-select"
                >
                  <option value="REGULAR">Regular Lecture</option>
                  <option value="PRACTICAL">Lab / Practical Session</option>
                  <option value="EXTRA">Extra / Remedial Class</option>
                </select>
              </div>

              <button type="submit" disabled={loading} className="ui-btn-primary w-full min-h-[44px]">
                <Play className="w-4 h-4" />
                <span>{loading ? 'Starting Session...' : 'Start Session & Load Students'}</span>
              </button>
            </form>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {/* Active Session Info Bar */}
          <div className="ui-card p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-bold text-blue-600">{activeSession.subject_code}</span>
                <span className="font-bold text-sm sm:text-base text-slate-900">{activeSession.subject_name}</span>
                <Badge status={activeSession.status} />
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Section: <strong>{activeSession.section_name}</strong> • Topic: "{activeSession.topic}" • {activeSession.session_date}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 font-bold border border-emerald-200 tabular-nums">
                P: {presentCount}
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 font-bold border border-rose-200 tabular-nums">
                A: {absentCount}
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 font-bold border border-amber-200 tabular-nums">
                L: {lateCount}
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 font-bold border border-indigo-200 tabular-nums">
                E: {excusedCount}
              </span>

              <div className="h-6 w-px bg-slate-200 mx-1 hidden sm:block" />

              <button
                type="button"
                onClick={() => markAll('PRESENT')}
                className="min-h-[36px] px-3 py-1.5 bg-slate-100 hover:bg-emerald-50 text-slate-700 hover:text-emerald-700 rounded-lg font-bold border border-slate-200 transition-colors cursor-pointer"
              >
                All Present
              </button>

              <button
                type="button"
                onClick={() => markAll('ABSENT')}
                className="min-h-[36px] px-3 py-1.5 bg-slate-100 hover:bg-rose-50 text-slate-700 hover:text-rose-700 rounded-lg font-bold border border-slate-200 transition-colors cursor-pointer"
              >
                All Absent
              </button>
            </div>
          </div>

          {/* Student List */}
          <div className="ui-card overflow-hidden">
            {/* Mobile Student Cards */}
            <div className="md:hidden divide-y divide-slate-100">
              {students.map((st) => (
                <div key={st.student_id} className="p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 truncate">
                        {st.first_name} {st.last_name}
                      </p>
                      <p className="text-xs font-mono text-slate-500">{st.roll_number}</p>
                    </div>
                    <Badge status={st.currentStatus} />
                  </div>

                  <div className="grid grid-cols-4 gap-1.5">
                    {['PRESENT', 'ABSENT', 'LATE', 'EXCUSED'].map((stKey) => {
                      const isSelected = st.currentStatus === stKey;
                      let btnStyle = 'bg-white border-slate-200 text-slate-600';
                      if (isSelected) {
                        if (stKey === 'PRESENT') btnStyle = 'bg-emerald-600 border-emerald-600 text-white font-bold';
                        else if (stKey === 'ABSENT') btnStyle = 'bg-rose-600 border-rose-600 text-white font-bold';
                        else if (stKey === 'LATE') btnStyle = 'bg-amber-600 border-amber-600 text-white font-bold';
                        else if (stKey === 'EXCUSED') btnStyle = 'bg-indigo-600 border-indigo-600 text-white font-bold';
                      }

                      return (
                        <button
                          key={stKey}
                          type="button"
                          onClick={() => setStudentStatus(st.student_id, stKey)}
                          className={`min-h-[40px] px-1 py-1.5 text-[11px] rounded-lg border transition-colors cursor-pointer ${btnStyle}`}
                        >
                          {stKey.slice(0, 3)}
                        </button>
                      );
                    })}
                  </div>

                  <input
                    type="text"
                    placeholder="Optional remark..."
                    value={st.remarks}
                    onChange={(e) => {
                      const val = e.target.value;
                      setStudents((prev) =>
                        prev.map((s) => (s.student_id === st.student_id ? { ...s, remarks: val } : s))
                      );
                    }}
                    className="ui-input text-xs min-h-[38px] py-2"
                  />
                </div>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50/90 border-b border-slate-200 text-slate-600 font-bold uppercase text-[11px]">
                  <tr>
                    <th className="py-3.5 px-4">Roll Number</th>
                    <th className="py-3.5 px-4">Student Name</th>
                    <th className="py-3.5 px-4">Attendance Status</th>
                    <th className="py-3.5 px-4">Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {students.map((st) => (
                    <tr key={st.student_id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4 font-mono font-bold text-slate-900">{st.roll_number}</td>
                      <td className="py-3.5 px-4 font-semibold text-slate-900">
                        {st.first_name} {st.last_name}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-1.5">
                          {['PRESENT', 'ABSENT', 'LATE', 'EXCUSED'].map((stKey) => {
                            const isSelected = st.currentStatus === stKey;
                            let btnStyle = 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100';
                            if (isSelected) {
                              if (stKey === 'PRESENT') btnStyle = 'bg-emerald-600 border-emerald-600 text-white font-bold shadow-sm';
                              else if (stKey === 'ABSENT') btnStyle = 'bg-rose-600 border-rose-600 text-white font-bold shadow-sm';
                              else if (stKey === 'LATE') btnStyle = 'bg-amber-600 border-amber-600 text-white font-bold shadow-sm';
                              else if (stKey === 'EXCUSED') btnStyle = 'bg-indigo-600 border-indigo-600 text-white font-bold shadow-sm';
                            }

                            return (
                              <button
                                key={stKey}
                                type="button"
                                onClick={() => setStudentStatus(st.student_id, stKey)}
                                className={`px-2.5 py-1.5 text-[11px] rounded-lg border transition-colors cursor-pointer ${btnStyle}`}
                              >
                                {stKey}
                              </button>
                            );
                          })}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <input
                          type="text"
                          placeholder="Optional remark..."
                          value={st.remarks}
                          onChange={(e) => {
                            const val = e.target.value;
                            setStudents((prev) =>
                              prev.map((s) => (s.student_id === st.student_id ? { ...s, remarks: val } : s))
                            );
                          }}
                          className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs w-48 focus:bg-white focus:border-blue-500 focus:outline-none"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Bottom Actions Bar */}
            <div className="p-4 bg-slate-50/80 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
              <span className="text-xs text-slate-500 font-medium">
                Total Enrolled: <strong>{students.length}</strong> students in {activeSession.section_name}
              </span>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSaveAttendance}
                  className="ui-btn-secondary w-full sm:w-auto"
                >
                  <Save className="w-4 h-4" />
                  <span>Save Draft</span>
                </button>

                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setShowFinalizeConfirm(true)}
                  className="inline-flex items-center justify-center gap-2 min-h-[40px] px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm cursor-pointer w-full sm:w-auto disabled:opacity-60"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Finalize & Close Session</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={showFinalizeConfirm}
        onClose={() => setShowFinalizeConfirm(false)}
        onConfirm={confirmFinalizeAttendance}
        title="Finalize Attendance Session"
        message="Finalize and lock this attendance session? Student dashboard statistics will update immediately."
        confirmLabel="Finalize & Close"
        variant="success"
        loading={saving}
      />
    </div>
  );
};
