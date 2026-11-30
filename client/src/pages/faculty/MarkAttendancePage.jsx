import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import api from '../../api/client';
import { Badge } from '../../components/common/Badge';
import { Check, X, Clock, HelpCircle, Save, CheckCircle2, Play, Users } from 'lucide-react';

export const MarkAttendancePage = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const [assignments, setAssignments] = useState([]);
  const [selectedAssignment, setSelectedAssignment] = useState('');
  const [topic, setTopic] = useState('Lecture Session');
  const [sessionType, setSessionType] = useState('REGULAR');

  // Active Session & Student list
  const [activeSession, setActiveSession] = useState(null);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  // Pre-load from state if navigated from timetable or dashboard
  useEffect(() => {
    fetchAssignments();
  }, []);

  const fetchAssignments = async () => {
    try {
      const res = await api.get('/api/faculty/my/assignments');
      const data = res.data?.data || [];
      setAssignments(data);

      if (location.state?.sessionId) {
        // Load existing session
        loadSessionAttendance(location.state.sessionId);
      } else if (data.length > 0) {
        setSelectedAssignment(data[0].assignment_id);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const startOrOpenSession = async (e) => {
    e.preventDefault();
    const assignment = assignments.find((a) => a.assignment_id === parseInt(selectedAssignment, 10));
    if (!assignment) return;

    try {
      setLoading(true);
      setMessage('');
      // Create session in backend
      const res = await api.post('/api/sessions', {
        subjectId: assignment.subject_id,
        sectionId: assignment.section_id,
        topic,
        sessionType,
        attendanceMode: 'MANUAL'
      });

      if (res.data?.success) {
        const sessionId = res.data.data.id;
        loadSessionAttendance(sessionId);
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Error starting session');
    } finally {
      setLoading(false);
    }
  };

  const loadSessionAttendance = async (sessionId) => {
    try {
      setLoading(true);
      const res = await api.get(`/api/attendance/session/${sessionId}`);
      if (res.data?.success) {
        setActiveSession(res.data.session);
        // Map students with default status
        const studentList = (res.data.students || []).map((s) => ({
          ...s,
          currentStatus: s.status === 'UNMARKED' ? 'PRESENT' : s.status,
          remarks: s.remarks || ''
        }));
        setStudents(studentList);
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Error loading attendance list');
    } finally {
      setLoading(false);
    }
  };

  const setStudentStatus = (studentId, status) => {
    setStudents(
      students.map((s) =>
        s.student_id === studentId ? { ...s, currentStatus: status } : s
      )
    );
  };

  const markAll = (status) => {
    setStudents(students.map((s) => ({ ...s, currentStatus: status })));
  };

  const handleSaveAttendance = async () => {
    if (!activeSession) return;
    try {
      setSaving(true);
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
      alert(err.response?.data?.message || 'Error saving attendance');
    } finally {
      setSaving(false);
    }
  };

  const handleFinalizeAttendance = async () => {
    if (!activeSession) return;
    if (!window.confirm('Finalize and lock this attendance session? Dashboard analytics will update.')) return;

    try {
      setSaving(true);
      // Save marks first
      const records = students.map((s) => ({
        studentId: s.student_id,
        status: s.currentStatus,
        remarks: s.remarks || null
      }));
      await api.post('/api/attendance/manual', {
        sessionId: activeSession.id,
        records
      });

      // Finalize session
      await api.post('/api/attendance/finalize', {
        sessionId: activeSession.id
      });

      alert('Attendance session finalized and closed successfully!');
      navigate('/faculty');
    } catch (err) {
      alert(err.response?.data?.message || 'Error finalizing attendance');
    } finally {
      setSaving(false);
    }
  };

  // Live status counters
  const presentCount = students.filter((s) => s.currentStatus === 'PRESENT').length;
  const absentCount = students.filter((s) => s.currentStatus === 'ABSENT').length;
  const lateCount = students.filter((s) => s.currentStatus === 'LATE').length;
  const excusedCount = students.filter((s) => s.currentStatus === 'EXCUSED').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-black text-slate-800 tracking-tight">Manual Attendance Portal</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Take roll call, record student attendance with one-click bulk actions and finalize sessions.
        </p>
      </div>

      {message && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-semibold flex items-center justify-between">
          <span>{message}</span>
          <button onClick={() => setMessage('')} className="text-emerald-600 hover:text-emerald-800 font-bold">×</button>
        </div>
      )}

      {/* Step 1: Session Selector / Creator (if not opened yet) */}
      {!activeSession ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-6 max-w-xl">
          <h3 className="text-sm font-bold text-slate-800 mb-3 flex items-center space-x-2">
            <Users className="w-4 h-4 text-blue-600" />
            <span>Start a Class Attendance Session</span>
          </h3>

          <form onSubmit={startOrOpenSession} className="space-y-3 text-xs">
            <div>
              <label className="block font-semibold mb-1">Select Assigned Course & Section *</label>
              <select
                required
                value={selectedAssignment}
                onChange={(e) => setSelectedAssignment(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border rounded-lg text-xs font-medium"
              >
                {assignments.map((a) => (
                  <option key={a.assignment_id} value={a.assignment_id}>
                    {a.subject_code} - {a.subject_name} ({a.section_name}) • {a.total_enrolled} Enrolled
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold mb-1">Lecture Topic / Notes</label>
              <input
                type="text"
                required
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g. Relational Calculus & Indexing"
                className="w-full px-3 py-2 bg-slate-50 border rounded-lg text-xs"
              />
            </div>

            <div>
              <label className="block font-semibold mb-1">Session Type</label>
              <select
                value={sessionType}
                onChange={(e) => setSessionType(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border rounded-lg text-xs"
              >
                <option value="REGULAR">Regular Lecture</option>
                <option value="PRACTICAL">Lab / Practical Session</option>
                <option value="EXTRA">Extra / Remedial Class</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold flex items-center justify-center space-x-2 shadow-xs"
            >
              <Play className="w-4 h-4" />
              <span>{loading ? 'Starting Session...' : 'Start Session & Load Students'}</span>
            </button>
          </form>
        </div>
      ) : (
        /* Step 2: Interactive Attendance Table */
        <div className="space-y-4">
          {/* Active Session Info Bar */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-mono text-xs font-bold text-blue-600">{activeSession.subject_code}</span>
                <span className="font-bold text-sm text-slate-800">{activeSession.subject_name}</span>
                <Badge status={activeSession.status} />
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Section: <strong>{activeSession.section_name}</strong> • Topic: "{activeSession.topic}" • Date: {activeSession.session_date}
              </p>
            </div>

            {/* Quick Summary Pill & Buttons */}
            <div className="flex items-center flex-wrap gap-2 text-xs">
              <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 font-bold border border-emerald-200">
                P: {presentCount}
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 font-bold border border-rose-200">
                A: {absentCount}
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 font-bold border border-amber-200">
                L: {lateCount}
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 font-bold border border-indigo-200">
                E: {excusedCount}
              </span>

              <div className="h-6 w-px bg-slate-200 mx-1 hidden sm:block" />

              <button
                type="button"
                onClick={() => markAll('PRESENT')}
                className="px-2.5 py-1.5 bg-slate-100 hover:bg-emerald-50 text-slate-700 hover:text-emerald-700 rounded-lg font-bold border border-slate-200 transition-colors"
              >
                Mark All Present
              </button>

              <button
                type="button"
                onClick={() => markAll('ABSENT')}
                className="px-2.5 py-1.5 bg-slate-100 hover:bg-rose-50 text-slate-700 hover:text-rose-700 rounded-lg font-bold border border-slate-200 transition-colors"
              >
                Mark All Absent
              </button>
            </div>
          </div>

          {/* Student List */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase text-[11px]">
                  <tr>
                    <th className="py-3 px-4">Roll Number</th>
                    <th className="py-3 px-4">Student Name</th>
                    <th className="py-3 px-4">Attendance Status</th>
                    <th className="py-3 px-4">Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {students.map((st) => (
                    <tr key={st.student_id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 font-bold text-slate-900">{st.roll_number}</td>
                      <td className="py-3 px-4 font-semibold text-slate-800">
                        {st.first_name} {st.last_name}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center space-x-1.5">
                          {['PRESENT', 'ABSENT', 'LATE', 'EXCUSED'].map((stKey) => {
                            const isSelected = st.currentStatus === stKey;
                            let btnStyle = 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100';
                            if (isSelected) {
                              if (stKey === 'PRESENT') btnStyle = 'bg-emerald-600 border-emerald-600 text-white font-bold shadow-2xs';
                              else if (stKey === 'ABSENT') btnStyle = 'bg-rose-600 border-rose-600 text-white font-bold shadow-2xs';
                              else if (stKey === 'LATE') btnStyle = 'bg-amber-600 border-amber-600 text-white font-bold shadow-2xs';
                              else if (stKey === 'EXCUSED') btnStyle = 'bg-indigo-600 border-indigo-600 text-white font-bold shadow-2xs';
                            }

                            return (
                              <button
                                key={stKey}
                                type="button"
                                onClick={() => setStudentStatus(st.student_id, stKey)}
                                className={`px-2.5 py-1 text-[11px] rounded-lg border transition-all ${btnStyle}`}
                              >
                                {stKey}
                              </button>
                            );
                          })}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <input
                          type="text"
                          placeholder="Optional remark..."
                          value={st.remarks}
                          onChange={(e) => {
                            const val = e.target.value;
                            setStudents(
                              students.map((s) =>
                                s.student_id === st.student_id ? { ...s, remarks: val } : s
                              )
                            );
                          }}
                          className="px-2.5 py-1 bg-slate-50 border border-slate-200 rounded text-xs w-48 focus:bg-white"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Bottom Actions Bar */}
            <div className="p-4 bg-slate-50 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
              <span className="text-xs text-slate-500 font-medium">
                Total Enrolled: <strong>{students.length}</strong> students in Section {activeSession.section_name}
              </span>

              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSaveAttendance}
                  className="px-3.5 py-2 text-xs font-bold rounded-lg bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 flex items-center space-x-1.5 shadow-2xs"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Draft</span>
                </button>

                <button
                  type="button"
                  disabled={saving}
                  onClick={handleFinalizeAttendance}
                  className="px-4 py-2 text-xs font-bold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white flex items-center space-x-1.5 shadow-xs"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Finalize & Close Session</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
